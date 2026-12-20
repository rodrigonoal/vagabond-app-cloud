# Orc construction review

The approved vest and isolated heads were sampled against the [frozen source](../../originals/index.json). The clothes and male head come from [Orc Clan](../../../sprite-studies/production/illustrated/orc-clan.png), the female crop from [Orc Kindred](../../../sprite-studies/production/illustrated/orc-kindred.png). The historical source sheet differs. All sixteen civilian combinations checked against the archive matched. Native coordinates below exclude the 24 px headroom.

| Control | Female | Male |
| --- | --- | --- |
| Source and isolated head | [Measurements](feminine-source.json), [crop](feminine-source-clean.png) | [Measurements](masculine-source.json), [bare](masculine-source-clean.png) |
| Blind choice west and east | Column 1, span 37.82 | Column 2, span 40.30 |
| Crown, chin, estimated width | 9, 50, 43 | 11, 53, 47 |
| Principal iris | 49.79, 30.21 | 47.80, 33.05 |
| Shoulder line | 55 | 58 |
| Near and far palm centers | 21.15, 66.86 and 73.52, 66.53 | 18.19, 73.44 and 76.71, 73.10 |
| Foot centers at ground 92 | 24.5 and 61.5 | 28 and 66.5 |
| Fitted overlays | [West](feminine-fit-west.png), [east](feminine-fit-east.png) | [West](masculine-fit-west.png), [east](masculine-fit-east.png) |

Both variants keep the broad graph. The original [unlabelled trials and keys](64666d41/) precede the change to two-handed spacing. The narrower female alternative cramped the shoulder and the widest made the trunk heavy in the axe strike. The wider male alternative separated the elbows from the torso. The female crown is obscured by hair. The male crown is measured before the outer outline. The initial low guards missed the palms by about 9.6 and 3.1 px respectively. Rest-only wrist targets preserve those landmarks without pinning a hand during an attack.

The legacy [female](feminine-source-gear.png) and [male](masculine-source-gear.png) equipment changes removed 361 and 456 body pixels at the vest when the lowered arms were masked. The new [west](equipment-west.png) and [east](equipment-east.png) comparisons render each pose twice with the same skeleton. The plate, glove and shoulder controls leave the joints unchanged. A 12 px grip interval let the fists overlap. Both tools now hold a fixed 16 px interval on these bodies. The [estimated glove clearance](equipment.json) is only 0.73 px, so painted hands need separate inspection. The rear glove at the bow comes close to the chin.

The [sequence](sequence.webm) shows the shared and fitted broad bodies during approach, pickup, slash and recovery. The first version let the male glove overlap the lifted boot by about 5.37 px. Flexion now follows the length of the arm and the height of the boot. The support hand also bends during the sword action. The approach keeps the handle clear of both the measured rest hand and the moving guard.

## Motion review

The new review checked both directions. The three weak moments now show a gap. The smallest measured gap over the male sequence was 0.80 px. Inspect the [female](feminine-motion.json) and [male](masculine-motion.json) elbow and clearance samples before binding boots or gloves. Review found no visible elbow jumps.

| Moment | West | East | Female gap | Male gap |
| --- | --- | --- | ---: | ---: |
| Step | [Before](before-22.png) / [after](after-22.png) | [Before](before-202.png) / [after](after-202.png) | 1.83 | 1.03 |
| Brake | [Before](before-53.png) / [after](after-53.png) | [Before](before-233.png) / [after](after-233.png) | 2.52 | 2.44 |
| Return | [Before](before-153.png) / [after](after-153.png) | [Before](before-333.png) / [after](after-333.png) | 4.20 | 1.80 |

## Reproduce with Vite running

```sh
node scripts/marionette/compare.mjs orc
node scripts/marionette/family-fit.mjs orc
node scripts/marionette/equipment.mjs orc
node scripts/marionette/reel.mjs orc
```

The first three compare against stored measurements and boards. The fourth records the clip again. The registered proportions are suitable for construction trials. Painted sleeves, tusks, boots, glove overlap, the traveler's mane and the visual transition into a two-handed hold still need review in the editor and both table windows.
