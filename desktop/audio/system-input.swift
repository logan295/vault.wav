import CoreAudio
import Foundation
import Darwin

func check(_ status: OSStatus, _ operation: String) throws {
    if status != noErr {
        throw NSError(domain: "Core Audio", code: Int(status),
                      userInfo: [NSLocalizedDescriptionKey: "\(operation) failed (\(status)). Check System Audio Recording access for .womp."])
    }
}

@available(macOS 14.2, *)
func capture() throws {
    let description = CATapDescription(stereoGlobalTapButExcludeProcesses: [])
    description.name = ".womp System Audio"
    description.isPrivate = true
    description.muteBehavior = .unmuted
    var tap = AudioObjectID(kAudioObjectUnknown)
    try check(AudioHardwareCreateProcessTap(description, &tap), "Opening system audio")
    defer { AudioHardwareDestroyProcessTap(tap) }

    var format = AudioStreamBasicDescription()
    var size = UInt32(MemoryLayout<AudioStreamBasicDescription>.size)
    var address = AudioObjectPropertyAddress(mSelector: kAudioTapPropertyFormat,
                                              mScope: kAudioObjectPropertyScopeGlobal,
                                              mElement: kAudioObjectPropertyElementMain)
    try check(AudioObjectGetPropertyData(tap, &address, 0, nil, &size, &format), "Reading system audio format")
    guard format.mFormatID == kAudioFormatLinearPCM,
          format.mFormatFlags & kAudioFormatFlagIsFloat != 0,
          format.mBitsPerChannel == 32, format.mSampleRate > 0 else {
        throw NSError(domain: "Unsupported system audio format", code: 1)
    }
    let configuration: [String: Any] = [
        kAudioAggregateDeviceNameKey: ".womp Private Audio Tap",
        kAudioAggregateDeviceUIDKey: UUID().uuidString,
        kAudioAggregateDeviceIsPrivateKey: true,
        kAudioAggregateDeviceTapAutoStartKey: true,
        kAudioAggregateDeviceTapListKey: [[
            kAudioSubTapUIDKey: description.uuid.uuidString,
            kAudioSubTapDriftCompensationKey: true
        ]]
    ]
    var device = AudioObjectID(kAudioObjectUnknown)
    try check(AudioHardwareCreateAggregateDevice(configuration as CFDictionary, &device), "Creating private audio input")
    defer { AudioHardwareDestroyAggregateDevice(device) }

    let analyzer = Analyzer(rate: format.mSampleRate)
    let output = DispatchSource.makeTimerSource(queue: DispatchQueue(label: "womp.system-audio.output"))
    output.schedule(deadline: .now(), repeating: .milliseconds(25))
    output.setEventHandler {
        guard let frame = analyzer.take() else { return }
        print("\(frame[0]) \(frame[1]) \(frame[2]) \(frame[3])")
        fflush(stdout)
    }
    var ioID: AudioDeviceIOProcID?
    try check(AudioDeviceCreateIOProcIDWithBlock(&ioID, device, nil) { _, input, _, _, _ in
        analyzer.process(input)
    }, "Setting up system audio")
    guard let io = ioID else { throw NSError(domain: "Missing audio callback", code: 1) }
    defer { AudioDeviceDestroyIOProcID(device, io) }
    try check(AudioDeviceStart(device, io), "Starting system audio")
    defer { AudioDeviceStop(device, io) }
    output.resume()
    defer { output.cancel() }
    let stopped = DispatchSemaphore(value: 0)
    signal(SIGTERM, SIG_IGN)
    let termination = DispatchSource.makeSignalSource(signal: SIGTERM, queue: DispatchQueue.global())
    termination.setEventHandler { stopped.signal() }
    termination.resume()
    // Closing the parent's pipe also stops capture if Electron exits unexpectedly.
    DispatchQueue.global().async {
        _ = FileHandle.standardInput.readDataToEndOfFile()
        stopped.signal()
    }
    stopped.wait()
}

final class Analyzer {
    private let lowAlpha: Float
    private let midAlpha: Float
    private let lock = NSLock()
    private var latest = SIMD4<Float>(repeating: 0)
    private var updated = false
    private var low: Float = 0
    private var belowHigh: Float = 0

    init(rate: Double) {
        lowAlpha = Float(1 - exp(-2 * .pi * 180 / rate))
        midAlpha = Float(1 - exp(-2 * .pi * 2_500 / rate))
    }

    func process(_ input: UnsafePointer<AudioBufferList>) {
        let buffers = UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating: input))
        guard let buffer = buffers.first, let data = buffer.mData, buffer.mNumberChannels > 0 else { return }
        let channels = Int(buffer.mNumberChannels)
        let count = Int(buffer.mDataByteSize) / MemoryLayout<Float>.size / channels
        guard count > 0 else { return }
        let samples = data.assumingMemoryBound(to: Float.self)
        var powers = SIMD4<Float>(repeating: 0)
        for frame in 0..<count {
            let first = samples[frame * channels]
            let second = channels > 1 ? samples[frame * channels + 1] : first
            // Pick the louder channel so out-of-phase stereo doesn't disappear.
            let value = abs(first) >= abs(second) ? first : second
            low += lowAlpha * (value - low)
            belowHigh += midAlpha * (value - belowHigh)
            let bands = SIMD4(value, low, belowHigh - low, value - belowHigh)
            powers += bands * bands
        }
        guard lock.try() else { return }
        for i in 0..<4 {
            let rms = sqrt(powers[i] / Float(count))
            latest[i] = max(rms, latest[i] * 0.94)
        }
        updated = true
        lock.unlock()
    }

    func take() -> SIMD4<Float>? {
        lock.lock()
        defer { lock.unlock() }
        guard updated else { return nil }
        updated = false
        return latest
    }
}

do {
    if #available(macOS 14.2, *) { try capture() }
    else { fputs("Mac System Audio requires macOS 14.2 or later.\n", stderr); exit(1) }
} catch {
    fputs("\(error.localizedDescription)\n", stderr)
    exit(1)
}
