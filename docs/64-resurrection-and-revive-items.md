# 64 · Resurrection, Stabilize and revive items (M14c)

- **Stabilize** (Cleric T1 skill, range 3, cd 2): puts the `stabilized` status on a Downed ally, so the 3-round Fallen timer stops. The ally stays Downed until healed by Raise, or stands at 1 HP when the battle is won.
- **Resurrect** and **Soul Call** (the `fallen` flag on their revive effect) can raise a *Fallen* member mid-battle. The target returns at the spell's HP percentage and takes one Wound (D29 cap of 3), applied when the battle syncs back to the record. Raise and the other revives still cannot reach the Fallen.
- **Revive items** (out of battle, in towns): Soul Candle (250g, shop) raises a Fallen member at 50% HP with a Wound. Phoenix Feather (one per boss win) does the same with no Wound. Angel's Tear (150g, shop) cures all Wounds on one member. Counts show in the campaign panel.
- No in-battle consumables, and no Smelling Salts: Stabilize and Raise cover that role (default D71).
- Healer AI weights Raise by +40 per round the ally has been Downed.
