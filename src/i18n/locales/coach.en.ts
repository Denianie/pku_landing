import type { CoachMessages } from './coach.es';

const coachEn: CoachMessages = {
  nav: 'Teams',
  tabs: { build: 'Build a team', top: 'Solo top', buzzwole: 'Buzzwole guide' },
  intro: {
    note: 'It measures how much a team looks like what pros assemble and checks every role-valid combination. It does not predict who wins: no public signal does.',
  },
  form: {
    myLane: 'My lane',
    lanes: { any: 'Any', top: 'Top', jungle: 'Jungle', bottom: 'Bottom' },
    mine: 'My Pokémon (optional)',
    none: 'The best one found',
    formation: 'Formation',
    formations: {
      'solo-top': 'Solo top · jungle · 3 bottom',
      'duo-top': 'Duo top · jungle · 2 bottom',
    },
    style: 'Style',
    styles: {
      best: 'Best overall',
      front: 'Front to back',
      dive: 'Dive',
      poke: 'Poke and range',
      pick: 'Isolate and finish',
      early: 'Early advantage',
      secure: 'Objective securing',
    },
    objective: '2:00 objective',
    exclude: 'Unavailable (banned or picked)',
    enemy: 'Opponent picks (optional)',
    addExclude: 'Add banned',
    addEnemy: 'Add opponent pick',
    lock: 'Other fixed Pokémon on my team',
    addLock: 'Fix a Pokémon',
    search: 'Find teams',
    searching: 'Checking combinations… {n} teams evaluated',
    again: 'Search again',
    remove: 'Remove {name}',
    choose: 'Choose…',
  },
  result: {
    title: 'Suggested teams',
    stats:
      '{evaluated} teams scored one by one (of up to {space} role assignments), in {s} s. The rest were discarded because even with the best possible synergy they could not beat the best ones.',
    empty: 'No team meets those conditions. Remove a lock or a ban.',
    why: 'Why',
    synergy: '{a} + {b}: pros play them together ×{lift} ({n} games).',
    win: 'How it wins',
    weak: 'What it lacks',
    threats: 'Watch out for',
    alternatives: 'If they take…',
    altItem: '{out} → {in}',
    plan: 'Teamfight script',
    playbook: '{name}’s plan',
    members: 'Your team',
    role: 'Role',
    lane: 'Lane',
    pctNote: 'Percentile against pro teams since June 2025.',
    mine: 'You',
  },
  missions: {
    engage: 'Opens the fight',
    front: 'Front line',
    damage: 'Main damage',
    peel: 'Protects',
    secure: 'Finishes and secures',
  },
  axes: {
    burst: 'Burst',
    sustain: 'Sustain',
    cc: 'Control',
    mobility: 'Mobility',
    secure: 'Securing',
  },
  lanes: { top: 'Top', jungle: 'Jungle', bottom: 'Bottom' },
  sources: {
    kit: 'unite-db mechanic; the advice is deduced',
    fact: 'Move text (unite-db)',
    guide: 'Guide (before the Nov 12, 2026 patch)',
    data: 'Pro games (Liquipedia)',
    principle: 'General principle',
  },
  evidence: 'See the sentence',
  book: {
    job: 'Your job',
    lane: 'In lane',
    entry: 'How you go in',
    target: 'Whom',
    unite: 'Your Unite Move',
    avoid: 'Avoid',
    duo: 'With your team',
  },
  notes: {
    job_engage: 'Your job: decide when the fight starts with your control.',
    job_front: 'Your job: stand in front, absorb and force answers while {damage} deals damage.',
    job_damage:
      'Your job: deal damage for as long as you live. Your life is worth more than one knockout.',
    job_peel: 'Your job: keep {damage} alive. If {damage} dies first, the fight is lost.',
    job_secure: 'Your job: finish weakened opponents and secure the objective’s last hit.',
    lane_top_solo:
      'Solo top: until 7:00 your goal is not to die and not to give away experience. Losing some goal is better than losing the game to a 1 v 2.',
    lane_top_1v2:
      'If two come, fall back to your goal and farm safely. Don’t chase a knockout that takes you away from it.',
    lane_duo_top:
      'Duo top: cover your partner and leave the lane only when the jungler can use it.',
    lane_jungle:
      'Jungle: farm your route, hit your level spikes and enter a lane when your control is ready.',
    lane_bottom: 'Bottom: play with your partners and don’t fight without them.',
    lane_unlocks:
      'You unlock {m1} at level {a}, {m2} at level {b} and the Unite Move at level {u}.',
    lane_early_strong: 'Guides rate it strong early: look for trades soon.',
    lane_early_average: 'Guides rate it average early: pick your fights.',
    lane_early_weak: 'Guides rate it weak early: avoid fights and farm until your spike.',
    lane_late: 'Scales late: it needs resources; alone, secure what you can without risking.',
    lane_sustain: '{move} heals or shields you: use it to lengthen trades in your favour.',
    lane_escape: '{move} moves you: if you spend it attacking, you have no way out.',
    lane_no_escape:
      'This moveset has no escape of its own: don’t cross the middle without vision or an ally.',
    lane_regis:
      'At 7:00 the Regis appear top and bottom, and at 8:00 Regidrago in the centre. Don’t fight for a Regi alone and behind.',
    entry_open: 'Open with {move} ({kind}{secs}).',
    entry_open_lock:
      'Open with {move}: targeted control ({kind}{secs}); aim it at the most dangerous opponent.',
    entry_unstoppable: 'Use {move} when you need it: you are unstoppable while it lasts.',
    entry_dash: '{move} is how you get there.',
    entry_wait_team: 'Don’t go in alone: wait until {front} can follow.',
    entry_after: 'Go in after {engage}, not before: wait until their control is spent or released.',
    entry_reach: 'Use {move} to get there.',
    entry_reach_unst:
      'Use {move} to get there: you are unstoppable during it, so the opponent’s control doesn’t cut your entry.',
    entry_range: 'Hit from your maximum distance, behind {front}.',
    entry_melee_damage: 'Go in second, once the control has landed on the opponents.',
    entry_peel: 'Stay next to {damage} and save your moves for whoever jumps on it.',
    entry_front:
      'Stand between the opponent and your damage ({damage}): if you let them past, it is alone.',
    entry_secure:
      'Don’t spend your finisher early: save it for whoever is left low or for the objective’s last hit.',
    entry_cc: 'Save {move} ({kind}{secs}) for whoever tries to escape or to stop whoever dives in.',
    target_execute: '{move} deals more damage the lower the opponent’s HP: look for the weakest.',
    target_lock:
      '{move} locks on ({kind}{secs}): use it on the most mobile or the one dealing most damage.',
    target_antiheal: '{move} reduces healing: use it on whoever heals the others.',
    target_dive:
      'Your mobility and damage let you reach the opposing carry: look for it when the rest are busy.',
    target_peel: 'Your target is whoever attacks your damage, not the nearest.',
    target_front: 'Hit whoever is in front and hold the line; don’t cross alone.',
    target_safe: 'Hit the nearest thing you can reach without exposing yourself.',
    unite_level: 'Your Unite Move, {move}, unlocks at level {lv}.',
    unite_cc: '{move} brings control ({kind}{secs}): good to open a fight or cut a retreat.',
    unite_execute: '{move} deals more damage to low-HP opponents: use it to close, not to open.',
    unite_unstoppable:
      'You are unstoppable during {move}: use it while the opponent still has control available.',
    unite_untargetable: '{move} takes you out of hits for a moment: it also helps you survive.',
    unite_ally: '{move} helps your team: use it when they are together and taking damage.',
    unite_self: '{move} gives you back or protects HP: save it to survive the first big hit.',
    avoid_melee_immobile:
      'Don’t go in without your own or an ally’s control: you are melee and slow, you get caught out of position.',
    avoid_squishy: 'Don’t stand in the front line: you don’t survive it.',
    avoid_no_escape:
      'You have no dash, dodge or unstoppable in this moveset: if you’re caught, you don’t leave.',
    avoid_spend_cc: 'Don’t spend {move} on just any target: it opens the fight.',
    avoid_early_fight: 'Avoid long fights before your level spike.',
    avoid_plain: 'Don’t chase opponents away from your team.',
    duo_pros: 'With {mate}: pros play them together ×{lift} ({n} games).',
    duo_chain: '{mate} uses {move} ({kind}{secs}): follow right after.',
    step_open: '{who} opens with {move} ({kind}{secs}).',
    step_open_lock: '{who} opens with {move}: targeted control ({kind}{secs}).',
    step_open_weak: '{who} starts with {move}; the team has no strong control to open.',
    step_open_none: 'Nobody on the team opens well: let the opponent come in and answer.',
    step_front:
      '{who} goes in after {engage} leaning on {move}, which makes it sturdier or unstoppable.',
    step_front_plain: '{who} goes in after {engage} and holds the front line.',
    step_damage_ranged: '{who} hits from behind {front}, at maximum distance.',
    step_damage_melee: '{who} goes in after {engage}, once the control has landed.',
    step_peel: '{who} saves {move} to protect {damage}.',
    step_peel_body: '{who} stays next to {damage} to protect it.',
    step_secure_exec: '{who} finishes whoever is low with {move}.',
    step_secure: '{who} finishes and secures the objective.',
    win_balanced: 'No dominant point: it wins by balance and by playing objectives well.',
    win_burst: 'Win through burst: look for fast knockouts (P{p}).',
    win_sustain: 'Win long fights: you last longer than the opponent (P{p}).',
    win_cc: 'Win by chaining control (P{p}).',
    win_mobility: 'Win by going in and out before they answer (P{p}).',
    win_secure: 'Win by securing objectives and finishes (P{p}).',
    weak_burst: 'Little burst (P{p}): it will be hard to kill fast.',
    weak_sustain: 'Low sustain (P{p}): don’t drag fights out.',
    weak_cc: 'Little control (P{p}): it will be hard to stop someone escaping or diving.',
    weak_mobility: 'Low mobility (P{p}): don’t get surrounded.',
    weak_secure: 'Little securing (P{p}): watch the objective’s last hit.',
    weak_damage: 'All damage is one type: the opponent can stack a single defence.',
  },
  threat: '{name}',
  top: {
    lead: 'Who can hold top on their own. It is a heuristic from Game8 lane stars, official stats and unite-db mechanics: it is not validated against results, because no public data says which lane each Pokémon played.',
    profiles: { hold: 'Hold and not die', pressure: 'Win the lane' },
    parts: {
      line: 'Lane (Game8)',
      survive: 'Own sustain',
      escape: 'Escape',
      disrupt: 'Control',
      early: 'Early',
      threat: 'Damage',
    },
    use: 'Use in my team',
    late: 'Scales late',
    proShare: 'Pro pick {p}',
    proNone: 'Not enough pro games',
    bestSet: 'Moveset for the job: {set}',
    jungle: 'Include junglers',
    note: 'Tanks and bruisers are favoured: a lone carry is what guides advise against.',
  },
  guide: {
    title: 'Buzzwole: how to get the most out of it',
    intro:
      'Melee grab brawler. You are neither the one who opens the fight nor the carry: you go in second, grab an important piece and keep it in your area while your team kills it.',
    legend:
      'Each point says where it comes from: kit (unite-db text), guide (with date) or principle (my reasoning).',
    sections: {
      gauge: 'The muscle gauge',
      builds: 'Which moveset to pick',
      before: 'Before the fight',
      enterSuper: 'Going in with Superpower',
      enterLeech: 'Going in with Leech Life',
      fight: 'Your teamfight role',
      unite: 'The Unite Move',
      mistakes: 'Mistakes that lose fights',
      top: 'Buzzwole top',
      matchups: 'Against whom',
    },
    items: {
      gauge: [
        {
          t: 'Up to 6 increments. They rise with basic attacks, Mega Punch, Lunge and Smack Down.',
          s: 'kit',
          q: 'muscle gauge increases',
        },
        {
          t: 'After 10 s out of combat you lose 1 increment every 5 s: charge it shortly before fighting.',
          s: 'kit',
          q: 'when Buzzwole has been out of combat for 10s, muscle gauge depletes by 1 increment every 5s',
        },
        {
          t: 'Superpower, Leech Life and Fell Stinger spend the whole gauge. Superpower and Fell Stinger gain 12.5% per increment: 75% more at 6.',
          s: 'kit',
          q: 'at a rate of 12.5% per increment',
        },
        {
          t: 'Leech Life starts at 4 hits and adds 1 per 2 increments; the first hit gains 1.5% per increment.',
          s: 'kit',
          q: 'Number of hits starts at 4 and increases by 1 per 2 increments',
        },
        {
          t: 'Superpower + (level 11) takes 3 s off its cooldown when the gauge reaches maximum.',
          s: 'kit',
          q: "Reduces the cooldown of this move by 3s when the user's muscle gauge reaches maximum",
        },
        {
          t: 'Smack Down + (level 13) gives 2 increments per enemy player hit by the slam.',
          s: 'kit',
          q: 'muscle gauge will now increase by 2 increments for each enemy player hit from the slam',
        },
      ],
      builds: [
        {
          t: 'Smack Down + Superpower (unite-db: Super Smack): grab, area and heavy hit. Items: Attack Weight, Weakness Policy, Focus Band; Eject Button.',
          s: 'guide',
        },
        {
          t: 'Lunge + Superpower (Super Lunge): holds trades better. Lunge lowers the opponent’s Attack by 30% and slows it.',
          s: 'kit',
          q: 'decreasing their Attack by 30% for 2.5s and slowing them by 30% for 1s',
        },
        {
          t: 'Smack Down + Leech Life (Smack Life): keeps one opponent pinned and heals you. Items: Accel Bracer, Attack Weight, Focus Band; Eject Button.',
          s: 'guide',
        },
        {
          t: 'Guides disagree: hotspawn (Feb 28, 2026) says Leech Life is picked more; unite-guide.com (unmaintained, undated) prefers Superpower. Try both with your team.',
          s: 'guide',
        },
      ],
      before: [
        {
          t: 'Arrive with a full gauge: hit a wild Pokémon or the front line in the 10 s before.',
          s: 'principle',
        },
        {
          t: 'Have the Eject Button ready: Buzzwole’s range is short and it helps you get in or out.',
          s: 'guide',
        },
        {
          t: 'Don’t be the first in: let your opener spend or force the opponent’s control.',
          s: 'principle',
        },
        {
          t: 'Choose one piece: an isolated opponent without cleanse or Eject Button.',
          s: 'principle',
        },
      ],
      enterSuper: [
        {
          t: 'Come in from a side, behind your tank, and land a basic attack to build gauge.',
          s: 'principle',
        },
        {
          t: 'Superpower at the target: you are unstoppable during it, so their control doesn’t cut your entry.',
          s: 'kit',
          q: 'Buzzwole is unstoppable during this move',
        },
        {
          t: 'If you grab someone you gain a 2 s shield and the slam also damages whoever is around.',
          s: 'kit',
          q: 'Buzzwole receives a shield that lasts for 2s',
        },
        {
          t: 'With Smack Down, throw another opponent up and reactivate it to teleport to them and slam them.',
          s: 'kit',
          q: 'buzzwole can activate this move again to teleport to the target and slam them into the ground',
        },
        {
          t: 'Finish with 2–3 basics (the third is boosted, heals and gives increments) and, if the gauge is full, repeat Superpower.',
          s: 'principle',
        },
        {
          t: 'Combo from an unmaintained guide (try it in practice): Superpower with a full gauge → Smack Down → basic → second Smack Down → basic until it recharges.',
          s: 'guide',
        },
      ],
      enterLeech: [
        {
          t: 'Leech Life grabs the opponent in the designated direction and you are unstoppable during it, but you have to aim it and land it.',
          s: 'kit',
          q: 'Grab and restrain an enemy in the designated direction, becoming unstoppable',
        },
        {
          t: 'Throw them up with Smack Down first, so you have time to grab them.',
          s: 'principle',
        },
        {
          t: 'It ends if you can’t act or the opponent uses Eject Button: check their items first.',
          s: 'kit',
          q: 'This move ends if Buzzwole becomes unable to act for any reason or if the restrained enemy escapes by using an Eject Button',
        },
        {
          t: 'Better against one isolated opponent than a group: while you hold one, the rest hit you.',
          s: 'principle',
        },
      ],
      fight: [
        {
          t: 'You go in second. Your job is to take one piece out of the fight: a carry without an escape, or whoever deals most damage.',
          s: 'principle',
        },
        {
          t: 'On a knockout or assist you gain movement and attack speed for 3 s: use it to go to the next target, not to chase far.',
          s: 'kit',
          q: 'movement speed is increased by 100% and basic attack speed increased by 50% for 3s',
        },
        {
          t: 'If your team already has an opener and a protector, you take the isolated piece; if not, don’t open: defend your goal.',
          s: 'principle',
        },
        {
          t: 'Don’t step past your line to fish for a grab: without your team it’s a 1 v 4.',
          s: 'principle',
        },
      ],
      unite: [
        {
          t: 'Ultra Swole Slam (level 9) hits the area and then goes for the opponent with the lowest HP percentage among those hit, with extra damage based on missing HP. You are unstoppable.',
          s: 'kit',
          q: 'the user targets the enemy with the lowest percentage of HP remaining among those hit',
        },
        {
          t: 'Use it to close, when several are already low. Don’t spend it to open.',
          s: 'principle',
        },
        {
          t: 'Against wild Pokémon it does not deal the missing-HP damage, so don’t count on it to finish a Regi or the final objective.',
          s: 'kit',
          q: 'Missing HP damage is not dealt',
        },
      ],
      mistakes: [
        { t: 'Spending an empty gauge: you lose up to 75% of Superpower’s bonus.', s: 'principle' },
        {
          t: 'Letting 10 s pass without hitting and arriving with an empty gauge.',
          s: 'kit',
          q: 'when Buzzwole has been out of combat for 10s, muscle gauge depletes',
        },
        {
          t: 'Going in before your opener, or chasing past your line: your range is short.',
          s: 'guide',
        },
        {
          t: 'Using Leech Life on someone with Eject Button or who can interrupt you.',
          s: 'kit',
          q: 'escapes by using an Eject Button',
        },
      ],
      top: [
        {
          t: 'Hold trades: boosted basics (every third) heal you and build gauge. Early on use Mega Punch and Fell Stinger.',
          s: 'kit',
          q: "restoring Buzzwole's HP and increasing muscle gauge by 1 increment",
        },
        {
          t: 'At level 5 you pick Superpower or Leech Life and at level 7 Smack Down or Lunge (unite-db levels). Until then don’t look for knockouts: farm and hold.',
          s: 'principle',
        },
        {
          t: 'Against someone who wins the trade, Lunge lowers their Attack by 30% for 2.5 s: it’s your best tool to hold.',
          s: 'kit',
          q: 'decreasing their Attack by 30% for 2.5s',
        },
        {
          t: 'If two attack you, fall back to your goal: you have no escape of your own except the Eject Button.',
          s: 'principle',
        },
      ],
      matchups: [
        {
          t: 'An unmaintained guide (undated) lists it as good against Metagross, Mimikyu, Blaziken, Blastoise, Tyranitar, Garchomp and Urshifu.',
          s: 'guide',
        },
        {
          t: 'And bad against Sylveon, Delphox, Cramorant, Chandelure, Clefable and Cinderace. The official note agrees on Cinderace because of its range.',
          s: 'guide',
        },
        {
          t: 'Treat it as a starting point: no public data measures these matchups on the current version.',
          s: 'principle',
        },
      ],
    },
    sourcesTitle: 'Sources of this guide',
    sources: [
      'Move text and builds: unite-db (data as of Nov 28, 2026).',
      'Buzzwole guide: unite-guide.com (unmaintained, undated) and hotspawn.com (Feb 28, 2026).',
      'Official launch note: unite.pokemon.com (no visible date).',
    ],
  },
};

export default coachEn;
