import {isRetiredVfx} from './vfx-policy';
import type { VfxClip } from "./types";
const LEGACY_STUDIO_CLIPS: VfxClip[] = [
{"id": "mantissa-064", "label": "Hex Reactor", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-064.mp4", "poster": "/vj-loops/thumbs/mantissa-064.jpg"},
{"id": "mantissa-065", "label": "Plasma Fracture", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-065.mp4", "poster": "/vj-loops/thumbs/mantissa-065.jpg"},
{"id": "mantissa-066", "label": "Cryo Circuit", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-066.mp4", "poster": "/vj-loops/thumbs/mantissa-066.jpg"},
{"id": "mantissa-067", "label": "Chrome Starburst", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-067.mp4", "poster": "/vj-loops/thumbs/mantissa-067.jpg"},
{"id": "mantissa-068", "label": "Obsidian Machine", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-068.mp4", "poster": "/vj-loops/thumbs/mantissa-068.jpg"},
{"id": "mantissa-069", "label": "Acid Alloy", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-069.mp4", "poster": "/vj-loops/thumbs/mantissa-069.jpg"},
{"id": "mantissa-076", "label": "Ember Matrix", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-076.mp4", "poster": "/vj-loops/thumbs/mantissa-076.jpg"},
{"id": "mantissa-077", "label": "Neon Bass Weave", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-077.mp4", "poster": "/vj-loops/thumbs/mantissa-077.jpg"},
{"id": "mantissa-078", "label": "Digital Collapse", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-078.mp4", "poster": "/vj-loops/thumbs/mantissa-078.jpg"},
{"id": "mantissa-079", "label": "Liquid Cyberchrome", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-079.mp4", "poster": "/vj-loops/thumbs/mantissa-079.jpg"},
{"id": "mantissa-083", "label": "Golden Velocity", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-083.mp4", "poster": "/vj-loops/thumbs/mantissa-083.jpg"},
{"id": "mantissa-084", "label": "Electric Current", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-084.mp4", "poster": "/vj-loops/thumbs/mantissa-084.jpg"},
{"id": "mantissa-085", "label": "Prism Surge", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-085.mp4", "poster": "/vj-loops/thumbs/mantissa-085.jpg"},
{"id": "mantissa-089", "label": "Inferno Helix", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-089.mp4", "poster": "/vj-loops/thumbs/mantissa-089.jpg"},
{"id": "mantissa-092", "label": "Toxic Triangle", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-092.mp4", "poster": "/vj-loops/thumbs/mantissa-092.jpg"},
{"id": "mantissa-093", "label": "Particle Reactor", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-093.mp4", "poster": "/vj-loops/thumbs/mantissa-093.jpg"},
{"id": "mantissa-094", "label": "Neon Triangle Rush", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-094.mp4", "poster": "/vj-loops/thumbs/mantissa-094.jpg"},
{"id": "mantissa-099", "label": "Event Horizon", "group": "Bass Impact / Mantissa", "src": "/vj-loops/mantissa-099.mp4", "poster": "/vj-loops/thumbs/mantissa-099.jpg"},
{"id": "mantissa-115", "label": "Chrome Fracture", "group": "Dubstep / heavy drops", "src": "/vj-loops/mantissa-115.mp4", "poster": "/vj-loops/thumbs/mantissa-115.jpg"},
{"id": "mantissa-116", "label": "Abyss Reactor", "group": "Dubstep / heavy drops", "src": "/vj-loops/mantissa-116.mp4", "poster": "/vj-loops/thumbs/mantissa-116.jpg"},
{"id": "mantissa-117", "label": "Liquid Impact", "group": "Dubstep / heavy drops", "src": "/vj-loops/mantissa-117.mp4", "poster": "/vj-loops/thumbs/mantissa-117.jpg"},
{"id": "mantissa-119", "label": "Magma Rush", "group": "Dubstep / heavy drops", "src": "/vj-loops/mantissa-119.mp4", "poster": "/vj-loops/thumbs/mantissa-119.jpg"},
{"id": "mantissa-127", "label": "Ember Flow / Mantissa 127", "group": "Mantissa / CC0", "src": "/vj-loops/mantissa-127.mp4", "poster": "/vj-loops/thumbs/mantissa-127.jpg"},
{"id": "mantissa-126", "label": "Particle Nebula / Mantissa 126", "group": "Mantissa / CC0", "src": "/vj-loops/mantissa-126.mp4", "poster": "/vj-loops/thumbs/mantissa-126.jpg"},
{"id": "mantissa-125", "label": "Plasma Silk / Mantissa 125", "group": "Mantissa / CC0", "src": "/vj-loops/mantissa-125.mp4", "poster": "/vj-loops/thumbs/mantissa-125.jpg"},
{"id": "mantissa-124", "label": "Golden Circuit / Mantissa 124", "group": "Mantissa / CC0", "src": "/vj-loops/mantissa-124.mp4", "poster": "/vj-loops/thumbs/mantissa-124.jpg"},
{"id": "mantissa-123", "label": "Crimson Machine / Mantissa 123", "group": "Mantissa / CC0", "src": "/vj-loops/mantissa-123.mp4", "poster": "/vj-loops/thumbs/mantissa-123.jpg"},
{"id": "mantissa-122", "label": "Chrome Mosaic / Mantissa 122", "group": "Mantissa / CC0", "src": "/vj-loops/mantissa-122.mp4", "poster": "/vj-loops/thumbs/mantissa-122.jpg"},
{"id": "mantissa-121", "label": "Amber Hyperspace / Mantissa 121", "group": "Mantissa / CC0", "src": "/vj-loops/mantissa-121.mp4", "poster": "/vj-loops/thumbs/mantissa-121.jpg"},
{"id": "mantissa-120", "label": "Obsidian Tunnel / Mantissa 120", "group": "Mantissa / CC0", "src": "/vj-loops/mantissa-120.mp4", "poster": "/vj-loops/thumbs/mantissa-120.jpg"},
  {
    "id": "ig-thermal-liquid-inferno",
    "label": "Liquid Inferno",
    "group": "ImmerGround / CC0",
    "src": "/vj-loops/ig-thermal-liquid-inferno.mp4",
    "poster": "/vj-loops/thumbs/ig-thermal-liquid-inferno.jpg"
  },
  {
    "id": "ig-thermal-tunnel-plasma",
    "label": "Plasma Tunnel",
    "group": "ImmerGround / CC0",
    "src": "/vj-loops/ig-thermal-tunnel-plasma.mp4",
    "poster": "/vj-loops/thumbs/ig-thermal-tunnel-plasma.jpg"
  },
  {
    "id": "ig-ascii-glitch-waves-rgb-glitch",
    "label": "RGB Wave",
    "group": "ImmerGround / CC0",
    "src": "/vj-loops/ig-ascii-glitch-waves-rgb-glitch.mp4",
    "poster": "/vj-loops/thumbs/ig-ascii-glitch-waves-rgb-glitch.jpg"
  },
  {
    "id": "ig-ascii-glitch-tunnel-ascii-dots",
    "label": "ASCII Tunnel",
    "group": "ImmerGround / CC0",
    "src": "/vj-loops/ig-ascii-glitch-tunnel-ascii-dots.mp4",
    "poster": "/vj-loops/thumbs/ig-ascii-glitch-tunnel-ascii-dots.jpg"
  },
  {
    "id": "ig-living-matter-violet-tide",
    "label": "Violet Tide",
    "group": "ImmerGround / CC0",
    "src": "/vj-loops/ig-living-matter-violet-tide.mp4",
    "poster": "/vj-loops/thumbs/ig-living-matter-violet-tide.jpg"
  },
  {
    "id": "ig-living-matter-coral-bloom",
    "label": "Coral Bloom",
    "group": "ImmerGround / CC0",
    "src": "/vj-loops/ig-living-matter-coral-bloom.mp4",
    "poster": "/vj-loops/thumbs/ig-living-matter-coral-bloom.jpg"
  },
  {
    "id": "ig-ink-smoke-double-helix",
    "label": "Ink Helix",
    "group": "ImmerGround / CC0",
    "src": "/vj-loops/ig-ink-smoke-double-helix.mp4",
    "poster": "/vj-loops/thumbs/ig-ink-smoke-double-helix.jpg"
  },
  {
    "id": "ig-ink-smoke-magenta-smoke",
    "label": "Magenta Smoke",
    "group": "ImmerGround / CC0",
    "src": "/vj-loops/ig-ink-smoke-magenta-smoke.mp4",
    "poster": "/vj-loops/thumbs/ig-ink-smoke-magenta-smoke.jpg"
  },
  {
    "id": "ig-living-matter-frost",
    "label": "Frost Fractals",
    "group": "Trippy / CC0",
    "src": "/vj-loops/ig-living-matter-frost.mp4",
    "poster": "/vj-loops/thumbs/ig-living-matter-frost.jpg"
  },
  {
    "id": "ig-living-matter-slime-veins",
    "label": "Slime Veins",
    "group": "Trippy / CC0",
    "src": "/vj-loops/ig-living-matter-slime-veins.mp4",
    "poster": "/vj-loops/thumbs/ig-living-matter-slime-veins.jpg"
  },
  {
    "id": "ig-living-matter-bone-maze",
    "label": "Bone Maze",
    "group": "Trippy / CC0",
    "src": "/vj-loops/ig-living-matter-bone-maze.mp4",
    "poster": "/vj-loops/thumbs/ig-living-matter-bone-maze.jpg"
  },
  {
    "id": "ig-living-matter-split-cells",
    "label": "Split Cells",
    "group": "Trippy / CC0",
    "src": "/vj-loops/ig-living-matter-split-cells.mp4",
    "poster": "/vj-loops/thumbs/ig-living-matter-split-cells.jpg"
  },
  {
    "id": "ig-ink-smoke-indigo-drop",
    "label": "Indigo Drop",
    "group": "Trippy / CC0",
    "src": "/vj-loops/ig-ink-smoke-indigo-drop.mp4",
    "poster": "/vj-loops/thumbs/ig-ink-smoke-indigo-drop.jpg"
  },
  {
    "id": "ig-ink-smoke-gold-bleed",
    "label": "Gold Bleed",
    "group": "Trippy / CC0",
    "src": "/vj-loops/ig-ink-smoke-gold-bleed.mp4",
    "poster": "/vj-loops/thumbs/ig-ink-smoke-gold-bleed.jpg"
  },
  {
    "id": "ig-ink-smoke-ink-storm",
    "label": "Ink Storm",
    "group": "Trippy / CC0",
    "src": "/vj-loops/ig-ink-smoke-ink-storm.mp4",
    "poster": "/vj-loops/thumbs/ig-ink-smoke-ink-storm.jpg"
  },
  {
    "id": "ig-ink-smoke-black-tide",
    "label": "Black Tide",
    "group": "Trippy / CC0",
    "src": "/vj-loops/ig-ink-smoke-black-tide.mp4",
    "poster": "/vj-loops/thumbs/ig-ink-smoke-black-tide.jpg"
  },
{"id": "ketamind-mono-funk-menagerie", "label": "KETAMIND / Monochrome Menagerie", "group": "KETAMIND / Custom", "src": "/vj-loops/ketamind/ketamind-mono-funk-menagerie-1080p.mp4", "poster": "/vj-loops/ketamind/ketamind-mono-funk-menagerie-poster.jpg"},
{"id": "ketamind-acid-stampede", "label": "KETAMIND / Acid Stampede", "group": "KETAMIND / Custom", "src": "/vj-loops/ketamind/ketamind-acid-stampede-1080p.mp4", "poster": "/vj-loops/ketamind/ketamind-acid-stampede-poster.jpg"},
{"id": "ketamind-neon-rat-race", "label": "KETAMIND / Neon Rat Race", "group": "KETAMIND / Custom", "src": "/vj-loops/ketamind/ketamind-neon-rat-race-1080p.mp4", "poster": "/vj-loops/ketamind/ketamind-neon-rat-race-poster.jpg"},
{"id": "ketamind-hypno-carousel", "label": "KETAMIND / Hypno Carousel", "group": "KETAMIND / Custom", "src": "/vj-loops/ketamind/ketamind-hypno-carousel-1080p.mp4", "poster": "/vj-loops/ketamind/ketamind-hypno-carousel-poster.jpg"},
{"id": "ketamind-rubber-rodeo", "label": "KETAMIND / Rubber Rodeo", "group": "KETAMIND / Custom", "src": "/vj-loops/ketamind/ketamind-rubber-rodeo-1080p.mp4", "poster": "/vj-loops/ketamind/ketamind-rubber-rodeo-poster.jpg"},
{"id": "ketamind-mono-funk-ink-vortex", "label": "KETAMIND / Ink Vortex", "group": "KETAMIND / Custom", "src": "/vj-loops/ketamind/ketamind-mono-funk-ink-vortex-1080p.mp4", "poster": "/vj-loops/ketamind/ketamind-mono-funk-ink-vortex-poster.jpg"},
{"id":"ketamind-acid-rat","label":"KETAMIND / Acid Rat","group":"KETAMIND / Custom","src":"/vj-loops/ketamind/ketamind-acid-rat-1080p.mp4","poster":"/vj-loops/ketamind/ketamind-acid-rat-poster.jpg"},
{"id":"ketamind-logo-orbit","label":"KETAMIND / Logo Orbit","group":"KETAMIND / Custom","src":"/vj-loops/ketamind/ketamind-logo-orbit-1080p.mp4","poster":"/vj-loops/ketamind/ketamind-logo-orbit-poster.jpg"},
{"id":"ketamind-hypnotic-swallow","label":"KETAMIND / Hypnotic Swallow","group":"KETAMIND / Custom","src":"/vj-loops/ketamind/ketamind-hypnotic-swallow-1080p.mp4","poster":"/vj-loops/ketamind/ketamind-hypnotic-swallow-poster.jpg"},
{"id":"ketamind-mono-funk-swallow","label":"KETAMIND / Mono Funk Swallow","group":"KETAMIND / Custom","src":"/vj-loops/ketamind/ketamind-mono-funk-swallow-1080p.mp4","poster":"/vj-loops/ketamind/ketamind-mono-funk-swallow-poster.jpg"},
{"id": "ketamind-acid-melt", "label": "KETAMIND / Acid Melt", "group": "KETAMIND / Custom", "src": "/vj-loops/ketamind/ketamind-acid-melt-1080p.mp4", "poster": "/vj-loops/ketamind/ketamind-acid-melt-poster.jpg"},
{"id": "ketamind-chrome-liquify", "label": "KETAMIND / Chrome Liquify", "group": "KETAMIND / Custom", "src": "/vj-loops/ketamind/ketamind-chrome-liquify-1080p.mp4", "poster": "/vj-loops/ketamind/ketamind-chrome-liquify-poster.jpg"},
{"id": "ketamind-solar-taffy", "label": "KETAMIND / Solar Taffy", "group": "KETAMIND / Custom", "src": "/vj-loops/ketamind/ketamind-solar-taffy-1080p.mp4", "poster": "/vj-loops/ketamind/ketamind-solar-taffy-poster.jpg"},
{"id": "ketamind-mono-funk-mutation", "label": "KETAMIND / Mono Mutation", "group": "KETAMIND / Custom", "src": "/vj-loops/ketamind/ketamind-mono-funk-mutation-1080p.mp4", "poster": "/vj-loops/ketamind/ketamind-mono-funk-mutation-poster.jpg"},
{"id":"horse-tinder-neigh-storm","label":"Neigh Storm","group":"Horse Tinder / Meme","src":"/vj-loops/horse-tinder/neigh-storm-1080p.mp4","poster":"/vj-loops/horse-tinder/neigh-storm-poster.jpg"},
{"id":"horse-tinder-horse-tinder-swiper","label":"Horse Tinder Swiper","group":"Horse Tinder / Meme","src":"/vj-loops/horse-tinder/horse-tinder-swiper-1080p.mp4","poster":"/vj-loops/horse-tinder/horse-tinder-swiper-poster.jpg"},
{"id":"horse-tinder-stable-match","label":"Stable Match","group":"Horse Tinder / Meme","src":"/vj-loops/horse-tinder/stable-match-1080p.mp4","poster":"/vj-loops/horse-tinder/stable-match-poster.jpg"},
{"id":"horse-tinder-neigh-dms","label":"Neigh DMs","group":"Horse Tinder / Meme","src":"/vj-loops/horse-tinder/neigh-dms-1080p.mp4","poster":"/vj-loops/horse-tinder/neigh-dms-poster.jpg"},
{"id":"ketamind-super-wonky-horse-morph","label":"KETAMIND / Super Wonky Horse Morph","group":"KETAMIND / Custom","src":"/vj-loops/ketamind/ketamind-super-wonky-horse-morph-1080p.mp4","poster":"/vj-loops/ketamind/ketamind-super-wonky-horse-morph-poster.jpg"}
];

export const STUDIO_CLIPS=LEGACY_STUDIO_CLIPS.filter(clip=>!isRetiredVfx(clip));
