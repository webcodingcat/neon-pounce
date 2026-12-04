# CHECKS: phase 08

## AV-15 A cleared ring bursts with a stronger flash, the points it scored rise from the ring, a lost life shakes the board briefly, and the user finds this satisfying and still smooth on the phone.

- Start: `npm run dev:phone`, then open the printed network URL (for example `http://192.168.178.68:5173/neon-pounce/`) on the phone.
- Setup: in "Settings", "Reduced effects" is off (it starts on if the phone is set to reduce motion).
- Steps: 1. Play until a ring is cleared; clear one in a single colour if you can. 2. Let the timer run out once to lose a life. 3. Play on into the higher levels (level 12 if you get there) and watch whether the game stays smooth. 4. Turn "Reduced effects" on in "Settings" (from the pause screen) and play a little more.
- Expected: a cleared ring flashes white and bursts outwards, "+points" rises from it ("×3" for a single-colour ring); a lost life shakes the board for a moment; it feels satisfying and never stutters. With "Reduced effects" on, the glow, the burst, the pop-up and the shake are gone; only the red flashes of a mis-tap and of a lost piece remain.
- Result: fits

## AV-14 (phone) On an Android phone a mis-tap, a lost life and a cleared ring vibrate while "Vibration" is on; on the iPhone the switch is hidden.

- Start: as above, on an Android phone with Chrome, and on the iPhone.
- Setup: phone not in silent or do-not-disturb mode that blocks vibration.
- Steps: 1. On Android: tap a full ring (mis-tap), clear a ring, lose a life. 2. Turn "Vibration" off in "Settings" and repeat. 3. On the iPhone: open "Settings".
- Expected: on Android each of these gives a short buzz (a lost life the longest), none with "Vibration" off; on the iPhone there is no "Vibration" switch.
- Result: fits
