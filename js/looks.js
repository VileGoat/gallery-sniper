// What a character looks like, packed into one number so it is cheap to send.
// bits 0-2 outfit colour, 3 woman, 4-5 hair colour, 6-7 extra, 8 skirt
"use strict";
const HAIR=[0x3b2a1a,0x141414,0xe8c15a,0xa8461f], HAIR_NAMES=['Brown','Black','Blonde','Ginger'];
const SKIRTS=[0x2d3436,0xecf0f1,0xf39c12,0x8e44ad,0xe84393,0xc0392b];   // one per outfit colour, always contrasting
const EXTRAS={man:['Nothing','Hat','Beard','Glasses'],woman:['Nothing','Hat','Ponytail','Glasses']};
const makeLook=o=>o.color|(o.female<<3)|(o.hair<<4)|(o.extra<<6)|((o.female&&o.skirt)<<8);
const readLook=l=>({color:l&7,female:(l>>3)&1,hair:(l>>4)&3,extra:(l>>6)&3,skirt:(l>>8)&1});
const cleanLook=l=>{const o=readLook(l|0); o.color%=6; return makeLook(o);};
const randomLook=(female=Math.random()*2|0)=>makeLook({color:Math.random()*6|0,female,hair:Math.random()*4|0,extra:Math.random()*4|0,skirt:Math.random()<.65?1:0});
