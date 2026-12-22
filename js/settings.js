// Game numbers you can tweak: speed, timer, stealing, glow, player limit.
"use strict";
const $=id=>document.getElementById(id);
const H=4.5, SPEED=2.3, BASE_TIME=300, EXTRA_TIME=30, STEAL=5, IDLE=20, IDLE_RADIUS=1.5, MAX_PLAYERS=16, BULLETS=5, GUARD_STRIKES=3;
const KINDS={painting:'Painting',trophy:'Trophy',ring:'Ring box'};
const OUTFITS=[[0xc0392b,0x222222,0],[0x2e86de,0x2d3436,1],[0x27ae60,0x6d4c41,0],[0xf1c40f,0x34495e,1],[0x8e44ad,0x1e1e1e,0],[0xecf0f1,0x1f3a5f,1]];
