# Environment V2 · The works below the dining hall

The reference build is 0.82.39, `ce6b166`. V2 depicts a working complex that decayed in place. Warm light comes from surviving machinery. Cold light comes from the outside world. The hero remains the cleanest moving silhouette.

## Projection and layers

- Keep the production camera. Floor art is seen vertically from above. Fixtures face south, with a shallow upper plane and a bottom-centre pivot. The visible front of a wall occupies 1–3 of the existing 32-unit cells. No diagonal grid or camera parallax against the collision mask.
- Assemble distant architecture at smaller scale, interrupted by nearer, taller bays. Trim the ground to the real walk mask. Reserve the first few units along the edge for contact shadow and reflected light. Keep overhead trim inside the solid footprint. Lift props with cast shadows towards the lower right.
- Use broad brush shapes at medium distance, dark ink contours on structural breaks, sharp flecks only on turned edges. Tile or slab joints should read at character scale. Reduce small-scale contrast on the floor, leave idle areas for combat. No new hot red rings, reward markers or interactable-looking signs.
- Only physical components move. Anchor machine loops at the mounting plate. Index hatch frames by actual hold time. Use graded animation cadence for low quality and still poses for Off, Reduced Motion or disabled effects. Paint before actors and warnings.
- Retain the previous artwork as a loading and failure fallback. Store editable sources and full resolution generations in EnvironmentStudio. Public builds use packed WebP modules only.

## Material and composition

| Place | Main silhouette and light | Floor and secondary chamber |
|---|---|---|
| Kitchen | Blue enamel cook line, copper hoods and fireboxes | Broken celadon ceramic, honey oak pantry |
| Basement | Deep green arcade of pump arches, wet bronze | Wet slate, vault plates |
| Food court | Plum gallery of shuttered counters, amber windows | Terrazzo fans, dusty staff room |
| Factory | Riveted gantries over orange heat, moving dies | Oil-dark steel, inspection cage |
| Yard | Interrupted limestone and an iron gate against a cool exterior | Moss in pavers, blue marble tomb |
| Forest | Knotted yew trunks, cool gaps and ochre caps | Root-bound earth and buried hollow |
| Ash | Soot-black crematorium vaults with furnace light | Coal under powdery ash |
| Circuit | Drowned switch banks, suspended cables, turquoise light | Patinated conductors in wet decking |
| Mirror | Fractured silver piers and lavender reflections | Dark glass with narrow cracks |
| Heart | Ribbed arches, wine-red vascular tangles | Dusky membrane, light confined to vessels |

## Previous environment master • paint specification

Baseline is the published 0.82.39 Wet Ceramic tree, 72e1b6a. Collision cells are 32 world units wide. Judge texture and silhouette at the ordinary combat camera using the same camera, density and decoded assets.

| Property | Art constraint |
|---|---|
| Projection | Existing overhead floor and front-facing north wall. Horizontal ledges, shallow upper surfaces, original sprite proportions. |
| Light and shadow | Upper-left key, front planes darker than tops. Short shadows down/right. Bright accents belong to existing lights and warnings. |
| Material | Broken highlights on worn metal, softer edges in wet areas, irregular joints on stone and soil. Keep floor repairs lower contrast than actors. |
| Composition | Elevated structure in opaque wall cells, flush work in walkable cells. Leave headroom for threats. Ground work precedes telegraphs. |
| Density | Work from large material masses to rivets, cracks and streaks that resolve at normal zoom. Bake static work once. |
| Palette | Kitchen blue-grey enamel and heat-tarnished brass; Basement damp olive concrete and steel; Food Court faded plum and terrazzo; Factory rust, iron and oil; Yard weathered limestone; Forest bark and moss. |
| Animation | Anchor the moving joint to its stationary mount. Respect reduced motion and effects controls. |
| Portal materials | Ash masonry and kiln slag; submerged conductors and corroded busbars; fractured silvered glass; layered living tissue. Preserve warning silhouettes. |

Previous local 0.82.1 visual experiments are separate from this branch. The named source archives and gallery were not found in the accessible project/download areas. Their prior integrations, WebP textures, props and flipbooks are present in the published tree.
