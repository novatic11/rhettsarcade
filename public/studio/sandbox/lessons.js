// The Sandbox tutorial. Steps work exactly like the ones in editor/tutorials.js.
const S=(say,at,o)=>({say,at,...o}),grew=f=>({mark:f,when:(ed,m)=>f(ed)>m}),changed=f=>({mark:f,when:(ed,m)=>f(ed)!==m});
export const SANDBOX={
 hello:{name:'A quick look around',mins:1,tiny:1,steps:[S('This is your world, and it already works as a game. Drag the ground to move, scroll to zoom, and hold the right mouse button to look around.','.ed-canvas',{next:1}),S('Things has every model. Land paints roads, shapes hills and builds whole neighbourhoods. Story holds missions and events. Player sets who you are, what you can do, and first or third person.','.ed-rail',{next:1}),S('Playtest drops you straight in. Wreck whatever you like. Your world is always back to normal afterwards.','[data-tut=play]',{next:1}),S('Everything saves by itself. Want to learn by making something? Open Tutorials at the top any time.','[aria-label=Tutorials]',{next:1})]},
 sandbox:{name:'Build a world and wreck it',mins:5,steps:[
  S('Welcome to the Sandbox. Drag the ground to move around, scroll to get closer, and hold the right mouse button to look around. W, A, S and D fly you about too.','.ed-canvas',{next:1}),
  S('Open Land.','[data-tut=mode-land]',{when:ed=>ed.mode==='land'}),
  S('Choose Build a district, then drag a big box on some free ground.','[data-tut=brush-district],.ed-canvas',{on:'district'}),
  S('A whole neighbourhood, roads and all! Open Things to add something special.','[data-tut=mode-things]',{when:ed=>ed.mode==='things'}),
  S('Pick a vehicle, then click a road to park it there. Comma and full stop turn it first.','[data-tut=cat-car],.ed-canvas',grew(ed=>ed.def.scenes.reduce((n,s)=>n+s.objects.filter(o=>o.t==='car').length,0))),
  S('Open Player. This is who you are and what you can do.','[data-tut=mode-player]',{when:ed=>ed.mode==='player'}),
  S('Try a quick start like Superhero or Giant monster. Or open Camera and switch to first person.','[data-mode=player] .w3-cats,[data-tut=set-camera]',changed(ed=>JSON.stringify(ed.def.settings))),
  S('Now give people something to do. Open Story, then Missions.','[data-tut=view-missions],[data-tut=mode-story]',{when:ed=>ed.view==='missions'}),
  S('Add a mission. Wreck buildings is a good one to start with.','.w3-cards .w3-cats',{on:'new-mission'}),
  S('Press Done to go back to your world.','[data-tut=bench-done]',{when:ed=>ed.view==='stage'}),
  S('Press Playtest and cause some trouble. Press Back to editing when you’re done.','[data-tut=play],.pt-stop',{on:'stop'}),
  S('That’s the heart of it. Find a good view, press the camera button for a cover picture, and publish when you’re happy.','[data-tut=snap]',{next:1,last:1})]}
};
