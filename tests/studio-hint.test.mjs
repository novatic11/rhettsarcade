import test from 'node:test';
import assert from 'node:assert/strict';
import {studioIdea} from '../public/studio-hint.js';
const titles=['Rustbound','Backrooms: For Science','Arcade Tycoon','Square Off'];
test('new game ideas Arcade Studio can make name the kind of game',()=>{
 for(const [text,kind] of [
  ['Please make a tower defense game with penguins','tower defense'],
  ['can you add an endless runner where you are a cat','endless runner'],
  ['I want a bullet-hell game in space','bullet hell'],
  ['Make a pizza shop tycoon!','tycoon'],
  ['You should make a game like Super Mario','platformer'],
  ['could you add a new puzzle game with ice','puzzle'],
  ['pls make an open world game like GTA','3D sandbox']])assert.equal(studioIdea(text,titles),kind,text);
});
test('it stays quiet for fixes, existing games and things the Studio cannot do',()=>{
 for(const text of ['','tycoon','Please add dark mode to the arcade','Please add tower defense waves to Rustbound','add an open world level to backrooms please','Arcade Tycoon needs more machines','The new platformer is broken, please look','Make a multiplayer tower defense game','make a platformer I can play with my friends','Please add more puzzles','Add more tycoon parts to Arcade Studio','Please make a racing game with trucks'])assert.equal(studioIdea(text,titles),'',text);
});
