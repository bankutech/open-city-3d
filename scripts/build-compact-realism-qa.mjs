import fs from 'node:fs';
const plan=JSON.parse(fs.readFileSync('docs/freecity/compact-masterplan/compact-world-plan.json'));
const checks={
 medical:['accessible patient arrival','working reception and waiting','consultation/ward/pharmacy area appropriate to the place','correct equipment and privacy zones'],
 fire:['open apparatus bays and separate vehicles','crew/public access','vehicle response and safe departure','no floating structural elements'],
 transit:['ticket and platform access','clear real vehicle/train paths','physical doors and boarding/alighting','readable signage and destination selection'],
 airport:['real airport access, terminal and runway','check-in and gates','aircraft/taxiways and apron activity','no inaccessible or floating structures'],
 raceway:['connected closed circuit','pit and spectator access','barriers follow the track','drift/vehicle interaction and safe reset'],
 port:['quay and shore access','real cargo handling and crane/vehicle movement','safe ship paths and docking','collision around water and dock'],
 dining:['purposeful restaurant/café/bakery facade','actual dining and kitchen layout','order/seat/checkout interaction','walkable aisle and realistic fixtures'],
 education:['correct lecture/library/lab/study arrangements','desks and reading/work areas','functional floors, stairs and doors','educational interaction'],
 retail:['product display, checkout and fitting/service area appropriate to type','usable entry and shopping aisles','shop action and inventory','no shelf collision blocking path'],
 residential:['identity-specific exterior and real windows','living, kitchen, bedrooms or rooms as appropriate','accessible floor/corridor/lift or stairs','furniture and home/hotel interactions'],
 office:['meaningful lobby and office floors','workstations, meeting areas and services','floor navigation and elevator/stairs','correct role-specific office interaction'],
 industrial:['appropriate loading, factory or utility space','realistic machinery or storage','safe walk and vehicle routes','purposeful service interactions'],
 civic:['public reception and correct purpose-specific rooms','accessible entrance/exit','visible signs and usable furniture','role-appropriate services'],
 entertainment:['actual venue, stage/cinema/studio or game area','seating or activity zone','functional entertainment interactions','comfortable access and visibility'],
 parking:['continuous vehicle access','real parking layout and ramp routing','correct parking interaction','no invisible walls'],
 service:['recognizable service equipment','vehicle access and safe bays','actual service or charging/fuel interaction','clear exit'],
 outdoor:['reachable physical location','purposeful paths and objects','correct outdoor activity for named destination','no unexplained water, cliff or boundary collision'],
};
const common=['source/reference and license recorded','geometry visually inspected from street and aerial angles','realistic material and lighting review','physical entrance, floor traversal and collision QA','functional gameplay test with zero critical JS/runtime errors','performance and LOD reviewed on target laptop'];
const items=[];
for(const site of plan.sites){const file='blender-assets/compact-base/records/'+site.id+'.json';const record=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
 items.push({id:site.id,name:site.name,city:site.city,kind:site.kind,family:record?.family??'pending',baseAsset:record?.asset??null,realismChecks:checks[record?.family]??['classify exact venue purpose and plan its actual activity'],commonChecks:common,realismStatus:'pending',gameplayStatus:'pending',collisionStatus:'pending'});
}
fs.writeFileSync('docs/freecity/compact-masterplan/REALISM_QA_650.json',JSON.stringify({required:650,rule:'Every site must pass individual design and actual gameplay criteria, base scaffold not a final model.',items},null,2));
console.log('Systematic realism requirements recorded for',items.length,'destinations');
