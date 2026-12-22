import Darwin
import CoreAudio
import Foundation
import AppKit

// Query the output processes off the realtime callback. Never enumerate
// windows or tab titles. A browser may expose only its audio helper.
@available(macOS 14.2, *)
func outputApps() -> [String] {
    func property(_ selector: AudioObjectPropertySelector) -> AudioObjectPropertyAddress {
        AudioObjectPropertyAddress(mSelector: selector, mScope: kAudioObjectPropertyScopeGlobal,
                                   mElement: kAudioObjectPropertyElementMain)
    }
    let system = AudioObjectID(kAudioObjectSystemObject)
    var list = property(kAudioHardwarePropertyProcessObjectList)
    var size: UInt32 = 0
    guard AudioObjectGetPropertyDataSize(system, &list, 0, nil, &size) == noErr, size > 0 else { return [] }
    var objects = [AudioObjectID](repeating: 0, count: Int(size) / MemoryLayout<AudioObjectID>.size)
    guard AudioObjectGetPropertyData(system, &list, 0, nil, &size, &objects) == noErr else { return [] }
    var apps = Set<String>()
    for object in objects where object != 0 {
        var active = property(kAudioProcessPropertyIsRunningOutput)
        var running: UInt32 = 0
        var bytes = UInt32(MemoryLayout<UInt32>.size)
        guard AudioObjectGetPropertyData(object, &active, 0, nil, &bytes, &running) == noErr,
              running != 0 else { continue }
        var pid = pid_t(0)
        var address = property(kAudioProcessPropertyPID)
        guard AudioObjectGetPropertyData(object, &address, 0, nil, &bytes, &pid) == noErr,
              pid > 0, pid != getpid() else { continue }
        let app = NSRunningApplication(processIdentifier: pid)
        if let name = app?.localizedName, !name.isEmpty {
            apps.insert(String(name.prefix(80)))
        } else {
            var buffer = [CChar](repeating: 0, count: Int(MAXPATHLEN))
            if proc_name(pid, &buffer, UInt32(buffer.count)) > 0 {
                apps.insert(String(cString: buffer))
            }
        }
    }
    return apps.sorted()
}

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
    output.schedule(deadline: .now(), repeating: .milliseconds(20))
    output.setEventHandler {
        let frames = analyzer.take()
        guard !frames.isEmpty else { return }
        print(frames.map { frame in
            let b = frame.bands
            return "\(frame.tick) \(b[0]) \(b[1]) \(b[2]) \(b[3])"
        }.joined(separator: " "))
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
    let sources = DispatchSource.makeTimerSource(queue: DispatchQueue(label: "womp.audio.sources", qos: .utility))
    sources.schedule(deadline: .now(), repeating: .seconds(1))
    var previous: [String]?
    sources.setEventHandler {
        let names = outputApps()
        guard names != previous, let data = try? JSONEncoder().encode(names) else { return }
        previous = names
        print("sources " + String(decoding: data, as: UTF8.self))
        fflush(stdout)
    }
    sources.resume()
    defer { sources.cancel() }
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
    // Aggregate 10 ms windows on the audio clock. Do not time transients from
    // Electron delivery or discard attacks between dispatch timer callbacks.
    struct Window {
        let tick: Int
        let bands: SIMD4<Float>
    }
    private var ring = Array(repeating: Window(tick: 0, bands: .zero), count: 32)
    private var written = 0
    private var read = 0
    private var tick = 0
    private let samplesPerTick: Double
    private var untilNext: Double
    private var accumulated = 0
    private var powers = SIMD4<Float>(repeating: 0)
    private var low: Float = 0
    private var belowHigh: Float = 0

    init(rate: Double) {
        samplesPerTick = rate / 100
        untilNext = samplesPerTick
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
        let right = channels == 1 && buffers.count > 1 && buffers[1].mDataByteSize >= buffer.mDataByteSize
            ? buffers[1].mData?.assumingMemoryBound(to: Float.self) : nil
        for frame in 0..<count {
            let first = samples[frame * channels]
            let second = channels > 1 ? samples[frame * channels + 1] : (right?[frame] ?? first)
            // Pick the louder channel so out-of-phase stereo doesn't disappear.
            let value = abs(first) >= abs(second) ? first : second
            low += lowAlpha * (value - low)
            belowHigh += midAlpha * (value - belowHigh)
            let bands = SIMD4(value, low, belowHigh - low, value - belowHigh)
            powers += bands * bands
            accumulated += 1
            untilNext -= 1
            if untilNext > 0 { continue }
            tick += 1
            let rms = (powers / Float(accumulated)).squareRoot()
            powers = .zero
            accumulated = 0
            untilNext += samplesPerTick
            // Audio must never block on the consumer.
            if lock.try() {
                ring[written % ring.count] = Window(tick: tick, bands: rms)
                written += 1
                lock.unlock()
            }
        }
    }

    func take() -> [Window] {
        var frames: [Window] = []
        frames.reserveCapacity(32)
        lock.lock()
        defer { lock.unlock() }
        read = max(read, written - ring.count)
        while read < written {
            frames.append(ring[read % ring.count])
            read += 1
        }
        return frames
    }
}

do {
    if #available(macOS 14.2, *) { try capture() }
    else { fputs("Mac System Audio requires macOS 14.2 or later.\n", stderr); exit(1) }
} catch {
    fputs("\(error.localizedDescription)\n", stderr)
    exit(1)
}
