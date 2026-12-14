from qualify import *
from produce import places
props={
 'forest':('a single looming crooked black willow tree, huge gnarled exposed twisted roots, thick trunk, draped with tattered moss and bracket fungi','tree'),
 'cemetery':('broken wrought iron spearhead graveyard fence between two tall crumbling gothic stone pillars with a heavy tangle of ivy','fence and pillars'),
 'mirror':('crown shaped cluster of tall jagged broken silver mirror shards in pale violet crystal, dark fractured edges, prismatic angular fragments','crystals'),
 'heart':('eerie arched organic doorway made of intertwined knotted red twisting sinew and ivory curved ribs, suspended red seed pod at center','arch'),
 'circuit':('ruined transformer with loops of broken cable, dark copper and verdigris, ceramic insulators','transformer'),
 'ash':('ornate tall ancient gothic black basalt funerary urn with glowing coals, bronze bands','urn'),
 'forest-b':('large dead tree trunk with web of exposed roots and amber fungi growing from its hollow trunk, twisted branches','tree'),
 'cemetery-b':('broken weathered stone gothic monument, overgrown with leafy ivy, cracked carved lion finial','monument')}
for i,(key,(p,what)) in enumerate(props.items()):
 try:
  f=run('study-'+key,folder=root/'05_Architecture',text='single isolated full object cutout, plain flat neutral grey background, orthographic elevation, front view, centered object fits in image, '+p,seed=423769+i,w=832,h=896,n=21)
  segment(f,what,'object-'+key)
 except Exception as e:print(e)
for source,what,name in [('kitchen-A','large copper tank','copper'),('basement-B','pillar','pump'),('foodcourt-B','small building','stall'),('slaughter-A','metal tower','tower'),('forest-A','tree trunk','trunk'),('cemetery-A','stone tomb','tomb')]:
 try:segment(concept/(source+'.png'),what,name)
 except Exception as e:print(e)
