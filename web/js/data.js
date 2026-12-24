/*
 * SPIDEYPOT — data.js
 * ------------------------------------------------------------------
 * This file is the "storybook" of the game. It holds the facts that
 * never change during a round: the six city servers, the five attack
 * waves, the scoring numbers, and the secret flag (locked in Base64).
 *
 * Nothing here talks to a real network. Every server and attacker is
 * pretend, so the game is safe to play anywhere.
 */
(function (root) {
  'use strict';

  /* The six fake city servers. Each one shows its service + port on
   * a card so the player can match an attacker's clue to the target. */
  const NODES = [
    {
      id: 'oscorp',
      name: 'Oscorp Lab',
      role: 'Genetics lab',
      service: 'SSH',
      port: 22,
      icon: 'flask',
      color: '#59e38b',
      blurb: 'Remote research terminal'
    },
    {
      id: 'bugle',
      name: 'Daily Bugle',
      role: 'Newsroom mail',
      service: 'SMTP',
      port: 25,
      icon: 'mail',
      color: '#ffd447',
      blurb: 'Mail server for breaking news'
    },
    {
      id: 'docks',
      name: 'Harbor Dock',
      role: 'Cargo file locker',
      service: 'FTP',
      port: 21,
      icon: 'anchor',
      color: '#4dc7ff',
      blurb: 'Old-school cargo file store'
    },
    {
      id: 'bank',
      name: 'Midtown Bank',
      role: 'City vault',
      service: 'HTTPS',
      port: 443,
      icon: 'bank',
      color: '#ff6464',
      blurb: 'Encrypted online vault'
    },
    {
      id: 'library',
      name: 'Queens Library',
      role: 'Public library',
      service: 'HTTP',
      port: 80,
      icon: 'book',
      color: '#7aa2ff',
      blurb: 'Public book catalog'
    },
    {
      id: 'subway',
      name: 'Subway Grid',
      role: 'Route finder',
      service: 'DNS',
      port: 53,
      icon: 'signal',
      color: '#c38bff',
      blurb: 'Finds stops and routes'
    }
  ];

  /* The five waves of the story. "attacks" are the bots' plans.
   * Every clue mentions the target's port or service so the puzzle
   * is always fair. "critical: true" attacks hurt more if they land. */
  const WAVES = [
    {
      number: 1,
      title: 'First Webs',
      subtitle: 'Warm up your spider-sense. Read each clue and match it to a server card.',
      timeLimit: 45,
      traps: 3,
      tip: 'A honeypot is a fake server that looks real. Attackers waste their time on it while the real servers stay safe.',
      attacks: [
        {
          bot: 'scan_bot_01',
          clue: 'Knock, knock! It is testing the library\u2019s public website on HTTP port 80.',
          nodeId: 'library',
          critical: false
        },
        {
          bot: 'mail_mite',
          clue: 'It is trying to send junk through the Daily Bugle\u2019s mail server on SMTP port 25.',
          nodeId: 'bugle',
          critical: false
        },
        {
          bot: 'port_prowler',
          clue: 'It keeps asking the subway\u2019s route finder who is online \u2014 DNS on port 53.',
          nodeId: 'subway',
          critical: false
        }
      ]
    },
    {
      number: 2,
      title: 'Password Storm',
      subtitle: 'The bots are guessing passwords. One strike is CRITICAL, so guard it first!',
      timeLimit: 36,
      traps: 3,
      tip: 'Honeypots are filled with fake files and fake passwords. Every guess a bot makes teaches defenders something.',
      attacks: [
        {
          bot: 'brute_force_betty',
          clue: 'Default passwords are being guessed at the genetics lab\u2019s remote terminal \u2014 SSH port 22.',
          nodeId: 'oscorp',
          critical: false
        },
        {
          bot: 'vault_vulture',
          clue: 'Someone is testing the padlock on Midtown Bank\u2019s online vault: HTTPS port 443.',
          nodeId: 'bank',
          critical: true
        },
        {
          bot: 'cargo_crawler',
          clue: 'A bot is rummaging through the Harbor Dock\u2019s file locker using FTP port 21.',
          nodeId: 'docks',
          critical: false
        }
      ]
    },
    {
      number: 3,
      title: 'Swarm!',
      subtitle: 'Four attacks are coming and you only have three traps. Let the right one pass.',
      timeLimit: 34,
      traps: 3,
      tip: 'With more attacks than traps, protect the CRITICAL target first. A normal breach costs 20 shield; a critical breach costs 30.',
      attacks: [
        {
          bot: 'glitch_goblin',
          clue: 'The library\u2019s public book catalog on HTTP port 80 is being scraped page by page.',
          nodeId: 'library',
          critical: false
        },
        {
          bot: 'headline_hacker',
          clue: 'Fake news alerts are being pushed to the Daily Bugle\u2019s mail server on port 25.',
          nodeId: 'bugle',
          critical: false
        },
        {
          bot: 'dns_demon',
          clue: 'The subway\u2019s route finder is flooded with lookups on DNS port 53.',
          nodeId: 'subway',
          critical: true
        },
        {
          bot: 'file_phantom',
          clue: 'Someone is trying to download the cargo file locker\u2019s secret stash over FTP port 21.',
          nodeId: 'docks',
          critical: false
        }
      ]
    },
    {
      number: 4,
      title: 'Smoke Screen',
      subtitle: 'No names this time \u2014 only descriptions. Match the service or port on each card.',
      timeLimit: 34,
      traps: 3,
      tip: 'Clues can describe a server without naming it. Find the port or service that matches the card.',
      attacks: [
        {
          bot: 'mirror_moth',
          clue: 'Encrypted web traffic is being probed at the place that stores the city\u2019s money \u2014 HTTPS port 443.',
          nodeId: 'bank',
          critical: true
        },
        {
          bot: 'shell_shocker',
          clue: 'A bot wants a command line at the genetics lab, and it is knocking on port 22.',
          nodeId: 'oscorp',
          critical: false
        },
        {
          bot: 'anchor_ant',
          clue: 'The cargo docks\u2019 old-school file service on port 21 is getting a suspicious login.',
          nodeId: 'docks',
          critical: false
        }
      ]
    },
    {
      number: 5,
      title: 'Final Strike',
      subtitle: 'The last wave has FOUR attacks, including two CRITICAL red alerts. Hold the line!',
      timeLimit: 36,
      traps: 3,
      tip: 'Trap both critical attacks and one more. The city can survive one normal breach \u2014 then the hidden flag is yours!',
      attacks: [
        {
          bot: 'web_head',
          clue: 'The Daily Bugle\u2019s mail server (SMTP port 25) is about to blast the whole city with spam.',
          nodeId: 'bugle',
          critical: true
        },
        {
          bot: 'vault_viper',
          clue: 'Midtown Bank\u2019s online vault on port 443 is being targeted.',
          nodeId: 'bank',
          critical: false
        },
        {
          bot: 'catalog_crusher',
          clue: 'A scraper is hammering the Queens Library\u2019s public web server on port 80.',
          nodeId: 'library',
          critical: false
        },
        {
          bot: 'signal_saboteur',
          clue: 'The subway\u2019s route-finding service is being poisoned \u2014 DNS port 53 is under attack!',
          nodeId: 'subway',
          critical: true
        }
      ]
    }
  ];

  /* Balance numbers live in one place so the game is easy to tweak. */
  const CONFIG = {
    startingShield: 100,
    normalDamage: 20,
    criticalDamage: 30,
    baseCatch: 100,
    criticalBonus: 50,
    comboBonus: 25,
    perfectBonus: 150
  };

  /* The hidden flag is stored as Base64 pieces, not as plain text.
   * Base64 is a simple encoding (not encryption). When the player wins,
   * engine.js joins these pieces and decodes them. */
  const FLAG_PARTS = ['VVIg', 'VEhF', 'IFdJTk5FUg=='];

  root.SpideyData = {
    NODES: NODES,
    WAVES: WAVES,
    CONFIG: CONFIG,
    FLAG_PARTS: FLAG_PARTS
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* This small line lets Node.js load the same file for automated tests. */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.SpideyData;
}
