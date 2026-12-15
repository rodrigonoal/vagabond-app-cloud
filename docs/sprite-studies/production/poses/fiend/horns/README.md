# Fiend / feminine / tied

The reference shows female haircut 4 (`tied`, shared head 7) with swept horns. The three plates are 7, 23 and 31 for curled, pointed and swept. Compare haircut 2 (`crop`, plates 5, 21, 29). All numbers are zero based except the haircuts shown in the picker.

[Editor](editor.png) shows the original, corrected and control rows. Columns run Enrolados, Pontiagudos, Para Trás. The [map](map.png) has the original pair of facings above the corrected pair. Each group has the three tied variants on the left and the same three controls on the right. [Before](before/) and [after](after/) contain the full selector screenshots and map captures. These are native pixel crops from the live interfaces. The control portraits match byte for byte in RGBA.

The lower row of [fiend-crowns](../../../illustrated/fiend-crowns.png) hid both horn bases beneath the hair, as requested by its [old brief](../../../illustrated/fiend-crowns.md). Plate 31 stopped at row 18 above the gold tie. Its control already overlapped the temple. The renderer selects a complete indexed head. Neither the separate locks behind the shoulder nor the eye and mouth overlays reach this seam. Moving a global layer would also change the already correct controls.

The offline packer isolates only the old near horn's fill and outline, checks the transparent matte against the hair keys and registers the [new illustrated horns](../../../illustrated/fiend-temple.png) onto that temple. See the [brief](../../../illustrated/fiend-temple.md) and [three fits](../../../illustrated/fiend.json). The new roots end on rows 26, 26 and 28, with the tie still visible behind each one. The far horn stays behind the fringe. Compared with 207aad1, only those three plates changed, entirely above row 31. Face, ears, ponytail silhouette and every other head are preserved.

Recreate the comparison with the Playwright pose review by setting VAGABOND_POSE_REVIEW to fiend and VAGABOND_ATTACHMENT_REVIEW to 3,1 on each build. Use coal hair, ice horns, rose skin, rings and heavy armor.
