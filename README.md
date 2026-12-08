# Last Crossroads

An AI vibe-coded, 8-bit-style zombie wave survival game at a rural crossroads. Survive increasingly difficult waves of zombies. Boss zombies spawn every 5 waves. Kill zombies and grab random loot crates for points to buy and upgrade 6 weapons. Share with your friends and see who can beat your best wave.

A top-down zombie wave shooter set at a small-town crossroads. Everything is drawn and heard by the browser. There is no install, no internet, and nothing to build.

![A rocket exploding among zombies at the crossroads](screenshots/rocket-explosion.png)

A rocket blast during a wave. The pistol, shotgun, SMG, rifle, LMG, and rocket sit along the bottom.

![The shop between waves, with six weapons and their upgrades](screenshots/shop.png)

The shop after a wave. Spend points to buy and upgrade six weapons, heal, then start the next wave.

## How to play

Download or clone this repository and open `index.html` in a browser. There is no install.

1. Download the repository (Code → Download ZIP) or clone it.
2. Open `index.html` in Chrome, Edge, or Firefox. Double-clicking it is enough.
3. Click **Start the night**.

Your best wave and best score are saved on this computer in the browser. They show on the title screen and the game-over screen.

## Controls

| What | How |
| --- | --- |
| Move | WASD or arrow keys |
| Aim | Mouse |
| Shoot | Hold the left mouse button, or hold Space |
| Reload | R |
| Change weapon | Number keys 1–6, the scroll wheel, or the buttons under the screen |
| Pause | Esc |
| Mute | M |

A gamepad works too. Left stick moves, right stick aims, right trigger shoots, right bumper reloads, left bumper cycles all six weapons, Start pauses, and the A button starts the next wave.

## The town

You fight at the intersection of Main Street and Mill Road. Four buildings stand around the crossroads: the farmhouse, the market, the chapel, and the red barn.

You can walk through every building. Each one has a door on the street side and a door on the back. You cannot get trapped inside. Cars, a well, short fences, and hedges are there to walk around. They slow zombies down if you keep moving.

Zombies walk in from the edges of the map and from the roads.

## How a round works

You start with a pistol and 100 health. Clear every zombie to finish the wave. A shop opens. Spend points, then press **Start wave** when you are ready. The pistol's ammo never runs out, so you can always keep fighting.

Kills give points. Clearing a wave gives a bonus: 32 points on wave 1, and 12 more points each wave after that.

During a wave, wooden crates appear. Walk over them.

- Most crates are bonus points.
- Some are ammo for a gun you already own.
- A rare crate improves one stat on a gun you own.

Between waves your guns finish reloading, using reserve ammo if they need it.

## Weapons and prices

Each gun can be upgraded six times in damage, fire rate, magazine, and reload. The rocket uses damage, blast size, reload, and reserve instead. The first four purchases cost the same as before. The fifth and sixth cost much more, so they are a late-game investment. The first pistol upgrades are still 48 points for damage, 58 for fire rate, 42 for a bigger magazine, and 52 for a faster reload.

| Weapon | Cost | What it is good at | Ammo |
| --- | --- | --- | --- |
| Pistol | Free, you start with it | Steady shots. Hold the mouse to keep firing. | Unlimited |
| Shotgun | 220 points | A wide blast. Up close it drops a walker, and often the one next to them. | Starts with 36 shells. A pack of 12 is 24 points. |
| SMG | 520 points | Same damage per shot as the pistol, and it fires much faster. | Starts with 180 rounds. A pack of 60 is 28 points. |
| Rifle | 980 points | Hard hits that punch through two extra zombies. | Starts with 56 rounds. A pack of 16 is 32 points. |
| LMG | 1,700 points | Hits like the rifle, punches through two extra zombies, big magazine, long reload, and you move slower while it fires. | Starts with 240 rounds. A pack of 100 is 36 points. |
| Rocket | 2,000 points | One slow rocket. It explodes on the first zombie, wall, or car. The blast does not hurt you. | Starts with 6 rockets. A pack of 2 is 80 points. Reload is about 3 seconds, down to about 2.3 fully upgraded. |

Damage per shot at each upgrade level. Level 0 is the gun as bought. Levels 1–4 match the previous version. Levels 5 and 6 are new.

| Weapon | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pistol | 12 | 17 | 22 | 27 | 32 | 37 | 42 |
| Shotgun pellet | 18 | 25 | 32 | 39 | 46 | 53 | 60 |
| SMG | 12 | 17 | 22 | 27 | 32 | 37 | 42 |
| Rifle | 28 | 36 | 44 | 52 | 60 | 68 | 76 |
| LMG | 24 | 33 | 42 | 51 | 60 | 69 | 78 |
| Rocket | 480 | 550 | 620 | 690 | 760 | 830 | 900 |

The shotgun still fires 6 pellets in the same spread. Up close, all six land on one zombie: 276 damage at level 4, and 360 at level 6. The rocket's blast is about the size of a boss slam circle (46 pixels across the radius when you buy it, 58 at level 4, 64 at level 6). Damage is full in the middle and about 65% at the rim.

At level 4, while the trigger is held and the magazine has not run dry, damage each second is still pistol 179, SMG 323, shotgun up close 400, rifle 480, LMG 1,140. A level 4 rocket is one 760-damage shot about every 2.5 seconds, about 300 damage each second.

Fully upgraded (level 6), while the trigger is held:

| Weapon | Damage each shot | Shots each second | Damage each second |
| --- | --- | --- | --- |
| Pistol | 42 | 6.5 | 273 |
| SMG | 42 | 11.9 | 500 |
| Shotgun, point blank | 360 | 1.7 | 612 |
| Rifle | 76 | 10.2 | 775 |
| LMG | 78 | 22 | 1,716 |
| Rocket | 900 | one shot every 2.3 s | 395 |

The rocket's single shot is the biggest hit in the game. Over time it is slower than the LMG, so the idea is to fire into a boss or a packed crowd and then switch guns.

The fifth and sixth purchase on each track cost more than the earlier curve. Pistol damage is 409 then 686. LMG damage is 714 then 1,201. Rocket damage is 777 then 1,305. The other tracks scale the same way.

In the shop, **Fill ammo** tops a gun up and shows the exact price. Healing is 30 points for 40 health, or a full heal that costs 1 point per missing health (at least 20).

## Zombies

They get a little faster, tougher, and more numerous every wave. Early waves are meant to be comfortable. Around wave 10 the fights get serious, and after that they keep climbing.

| Type | Shows up | What to know |
| --- | --- | --- |
| Walker | Wave 1 | Slow and steady. Wave 1 walkers have 20 health and deal 8 damage. By wave 10 they have 56 health. |
| Runner | Wave 3 | Fast and fragile. Shoot them first if they get close. |
| Brute | Wave 6 | Slow and thick. A wave 6 brute has about 166 health. |
| Spitter | Wave 8 | Hangs back and lobs a green blob. The blob is easy to step away from. Rush them if you can. |
| Bruiser | Wave 11 | A smaller boss mixed in with the crowd. One at first, then more. |
| Elite | Wave 21 | A walker or runner with a red stripe. About two and a half times the health. |
| Boss | Every 5th wave | A big slow zombie with a name. Big Ned is first. A red circle on the ground is a slam. The inner ring closes, and the hit lands when it finishes. Walk out. |

Rough headcounts:

| Wave | Who shows up |
| --- | --- |
| 1 | 5 walkers |
| 2 | 7 walkers |
| 3 | 7 walkers, 2 runners |
| 4 | 8 walkers, 3 runners |
| 5 | 6 walkers, 2 runners, and Big Ned |
| 6 | 8 walkers, 3 runners, 1 brute |
| 7 | 8 walkers, 4 runners, 1 brute |
| 8 | 8 walkers, 4 runners, 1 brute, 1 spitter |
| 9 | 8 walkers, 4 runners, 2 brutes, 2 spitters |
| 10 | 5 walkers, 2 runners, 1 brute, 1 spitter, and Mama Bramble |
| 11 and after | The crowd keeps growing. Bruisers join at wave 11. |
| 21 and after | Elites join, and the crowd, health, and speed all climb faster. |

There is no last wave. The night keeps going until you fall.

Through wave 20, health climbs in a straight line. A walker has 20 health on wave 1, 56 on wave 10, and 96 on wave 20. After wave 20 that line steepens: about 238 health on wave 30 and about 440 on wave 40. Brutes, bruisers, and bosses steepen a little faster than that. Speed climbs too, but it stops at a cap so nobody becomes a blur. Walkers stay slower than you (up to 98). Runners can catch you (up to 170). Bosses stay slow enough to walk away from (up to 54).

More bodies show up as well, including extra bruisers, and the pack is capped around 40 so the screen stays readable. From wave 21, some of them are elites.

Boss health before the late jump, then after it:

| Wave | Name | Health | Touch | Slam |
| --- | --- | --- | --- | --- |
| 5 | Big Ned | 280 | 13 | 9 |
| 10 | Mama Bramble | 700 | 16 | 12 |
| 15 | Silo Sam | 1,260 | 19 | 15 |
| 20 | Ol' Tirefire | 1,960 | 22 | 18 |
| 25 | The County Line | 3,780 | 25 | 21 |
| 30 | Grandpa Gulch | 6,426 | 28 | 24 |
| 40 | Road Boss 8 | 14,784 | 34 | 30 |

A boss slam warns you for about a second and a quarter. A bruiser's warning is a little shorter. The red circle is the whole blast. The bright ring inside it shrinks to the middle, and the hit lands exactly when that ring closes. A short warning tone plays when the circle appears.

You have a short breather after each hit, about two-thirds of a second, so a pile of zombies cannot delete you in a single moment. Keep moving anyway.

## Tips

- Run through a building if you get crowded. Go in one door and out the other.
- The pistol is always there. Spend points on a shotgun when you can, then an SMG, then a rifle. The LMG is the heavy gun for later, and you walk slower while it is firing.
- Red circles on the ground are slams. Stay outside the circle until the inner ring closes.
- Crates are worth a short detour when the street is quiet.
- Mute with M if you are playing late.

## For tinkerers

Add `?debug=1` to the address bar for test buttons: god mode, skip the wave, jump to a boss, add points, heal, or lose on purpose. Those buttons are not part of the normal game.
