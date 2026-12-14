// Quest system: 3 quest types per seed

import { createRandom } from './random.js';
import { QUEST_TYPES, QUEST_DESC, ENCOUNTERS, BACKTRACK_CHANGES, REGIONS } from './config.js';

/** Generate quest for a seed */
export function generateQuest(seed) {
  const rand = createRandom(seed + 0x9E3779B9);
  const questType = rand.choose(QUEST_TYPES);
  const quest = {
    type: questType,
    description: QUEST_DESC[questType],
    objectiveRegion: rand.nextRange(REGIONS - 3, REGIONS - 1), // Objective in last 3 regions
    clueRegion: rand.nextRange(1, REGIONS - 4), // Clue in middle regions
    clueText: '',
    completed: false,
    trueClueFound: false,
  };

  // Generate true clue text based on quest type
  const encounterTemplates = ENCOUNTERS[questType];
  const template = rand.choose(encounterTemplates);
  quest.clueText = template.clueHint;

  return quest;
}

/** Check if quest is completed */
export function checkQuestComplete(quest, playerRegion, hasObjective) {
  if (quest.type === 'relic' && hasObjective) {
    quest.completed = true;
    return true;
  }
  if (quest.type === 'curse' && hasObjective) {
    quest.completed = true;
    return true;
  }
  if (quest.type === 'beast' && hasObjective) {
    quest.completed = true;
    return true;
  }
  return false;
}

/** Get encounter for current region and quest */
export function getEncounter(quest, regionId, rand) {
  if (regionId === quest.objectiveRegion) {
    // Final encounter at objective
    return {
      text: `The ${quest.type === 'relic' ? 'Star Relic' : quest.type === 'curse' ? 'Curse Stone' : 'Mountain Beast'} lies before you.`,
      danger: 5,
      isFinal: true,
      questType: quest.type,
    };
  }

  // 30% chance of encounter in other regions
  if (rand.next() < 0.3) {
    const templates = ENCOUNTERS[quest.type];
    const template = rand.choose(templates);
    return {
      text: template.text,
      danger: template.danger,
      isFinal: false,
      clueHint: template.clueHint,
      questType: quest.type,
    };
  }

  return null;
}

/** Resolve encounter with player choice */
export function resolveEncounter(encounter, choice, gear, rand) {
  const hasGear = gear.some(g => g === 'cloak' || g === 'rope' || g === 'lantern');
  const hasWeapon = gear.some(g => g === 'pickaxe');
  const hasBoots = gear.some(g => g === 'boots');

  let success = false;
  let damage = 0;
  let message = '';

  const danger = encounter.danger;
  let effectiveDanger = danger;

  // Gear effects
  if (encounter.questType === 'beast' && gear.includes('lantern')) effectiveDanger -= 2;
  if (encounter.questType === 'curse' && gear.includes('lantern')) effectiveDanger -= 1;
  if (encounter.questType === 'relic' && gear.includes('pickaxe')) effectiveDanger -= 1;
  if (hasBoots) effectiveDanger -= 1;
  if (gear.includes('cloak')) effectiveDanger -= 1;

  effectiveDanger = Math.max(1, effectiveDanger);

  switch (choice) {
    case 'fight':
      success = rand.next() < (0.6 - effectiveDanger * 0.08);
      damage = success ? 0 : rand.nextRange(1, 2);
      message = success ? 'You drive it back!' : 'The attack wounds you.';
      break;
    case 'flee':
      success = rand.next() < (0.7 - effectiveDanger * 0.05);
      damage = success ? 0 : 1;
      message = success ? 'You escape unharmed.' : 'You stumble while fleeing.';
      break;
    case 'parley':
      success = rand.next() < (0.4 - effectiveDanger * 0.05);
      damage = success ? 0 : 1;
      message = success ? 'It lets you pass.' : 'Words fail. It strikes.';
      break;
    case 'sneak':
      success = rand.next() < (0.5 - effectiveDanger * 0.06);
      damage = success ? 0 : 1;
      message = success ? 'You slip past unseen.' : 'You are discovered.';
      break;
  }

  // Cloak gives sneak bonus
  if (choice === 'sneak' && gear.includes('cloak')) {
    success = true;
    damage = 0;
    message = 'Your cloak hides you perfectly.';
  }

  // Rope gives flee bonus
  if (choice === 'flee' && gear.includes('rope')) {
    success = true;
    damage = 0;
    message = 'Your rope carries you to safety.';
  }

  return { success, damage, message, clueRevealed: success && encounter.clueHint && !encounter.isFinal };
}

/** Get backtrack change message */
export function getBacktrackChange(rand) {
  return rand.choose(BACKTRACK_CHANGES);
}