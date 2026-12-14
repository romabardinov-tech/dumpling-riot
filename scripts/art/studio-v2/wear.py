from produce import *
variations={
'kitchen':'large island of shattered cold gray floor tiles and crumbling mortar, bare damp concrete revealed by missing tiles, long black grease streaks and porcelain fragments',
'basement':'wet smooth slate under rippling shallow blue water, streaks of golden mineral deposits, clumps of worn concrete',
'foodcourt':'worn fine terrazzo floor and inlaid starburst ornament of golden brass and burgundy marble with faded rose tesserae, darker chipped polished stone',
'slaughter':'inset factory iron diamond tread grating, black oily steel floor tracks with parallel lines of shiny rails, yellow chipped paint edges, scratched metal panels',
'cemetery':'ancient abandoned earth, broken gravestone inscriptions in deep umber mud, gold maple leaf litter, dark dry soil',
'forest':'dirt forest trail of damp dark brown muddy earth, pine needles fallen leaves, small pebbles, tiny golden mushrooms and thick moss patches',
'ash':'charcoal soot powder with scattered blackened timber splinters and rusty orange embers',
'circuit':'shallow midnight teal water on broken dark blue slate, corroded metal joints and fine golden electric cables',
'mirror':'shattered dark amethyst glass and larger obsidian slabs, reflective silver glints in an indigo base',
'heart':'interlocking burgundy muscles and large branching blood vessels over wine dark webbing, skeletal ivory slivers'}
for i,(k,prompt) in enumerate(variations.items()):
 run(k+'-wear',root/'04_Textures',text=surface+prompt,seed=182173+i,w=896,h=896,n=21)
