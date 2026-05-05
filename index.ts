// ── SRP · Entities ───────────────────────────────────────────────────────────

class Player {
  readonly id: number;
  name: string;
  points: number;

  constructor(id: number, name: string, points: number = 0) {
    this.id = id;
    this.name = name;
    this.points = points;
  }
}

type Result = "1-0" | "0-1" | "1/2-1/2" | null;

class Round {
  white: Player;
  black: Player;
  result: Result;

  constructor(white: Player, black: Player) {
    this.white = white;
    this.black = black;
    this.result = null;
  }
}

class ScoreTracker {
  apply(round: Round): void {
    if (round.result === "1-0") {
      round.white.points += 1;
    } else if (round.result === "0-1") {
      round.black.points += 1;
    } else if (round.result === "1/2-1/2") {
      round.white.points += 0.5;
      round.black.points += 0.5;
    }
  }
}

// ── OCP · Pairing Strategies ──────────────────────────────────────────────────

interface PairingStrategy {
  pair(players: Player[]): Round[];
}

class RoundRobinPairing implements PairingStrategy {
  pair(players: Player[]): Round[] {
    const rounds: Round[] = [];
    for (let i = 0; i < players.length - 1; i++) {
      for (let j = i + 1; j < players.length; j++) {
        rounds.push(new Round(players[i], players[j]));
      }
    }
    return rounds;
  }
}

class SwissPairing implements PairingStrategy {
  pair(players: Player[]): Round[] {
    const sorted = [...players].sort((a, b) => b.points - a.points);
    const rounds: Round[] = [];
    for (let i = 0; i < sorted.length - 1; i += 2) {
      rounds.push(new Round(sorted[i], sorted[i + 1]));
    }
    return rounds;
  }
}

// ── LSP · Player Subtypes ─────────────────────────────────────────────────────

class TitledPlayer extends Player {
  title: "GM" | "IM" | "FM";

  constructor(id: number, name: string, title: "GM" | "IM" | "FM", points: number = 0) {
    super(id, name, points);
    this.title = title;
  }

  displayName(): string {
    return `${this.title} ${this.name}`;
  }
}

function label(player: Player): string {
  return player instanceof TitledPlayer ? player.displayName() : player.name;
}

// ── ISP · Interfaces ──────────────────────────────────────────────────────────

interface INotifiable {
  notify(message: string): void;
}

interface IReportable {
  report(players: Player[]): void;
}

// ── DIP · Services ────────────────────────────────────────────────────────────

class ConsoleNotifier implements INotifiable {
  notify(message: string): void {
    console.log(`  [result] ${message}`);
  }
}

class StandingsReporter implements IReportable {
  report(players: Player[]): void {
    console.log("  Standings:");
    [...players]
      .sort((a, b) => b.points - a.points)
      .forEach((p) => console.log(`    ${label(p)}: ${p.points} pts`));
  }
}

class TournamentManager {
  private tracker: ScoreTracker;
  private strategy: PairingStrategy;
  private notifier: INotifiable;
  private reporter: IReportable;

  constructor(strategy: PairingStrategy, notifier: INotifiable, reporter: IReportable) {
    this.tracker = new ScoreTracker();
    this.strategy = strategy;
    this.notifier = notifier;
    this.reporter = reporter;
  }

  run(players: Player[]): void {
    const rounds = this.strategy.pair(players);
    const results: Array<"1-0" | "0-1" | "1/2-1/2"> = [
      "1-0", "0-1", "1/2-1/2", "1-0", "0-1", "1/2-1/2",
    ];

    rounds.forEach((round, i) => {
      round.result = results[i % results.length];
      this.tracker.apply(round);
      this.notifier.notify(`${label(round.white)} vs ${label(round.black)} → ${round.result}`);
    });

    this.reporter.report(players);
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

const players: Player[] = [
  new TitledPlayer(1, "Kasparov", "GM"),
  new TitledPlayer(2, "Carlsen", "GM"),
  new TitledPlayer(3, "Nepomniachtchi", "IM"),
  new Player(4, "Fischer"),
];

const notifier = new ConsoleNotifier();
const reporter = new StandingsReporter();

console.log("── Round Robin ──────────────────────────────────");
new TournamentManager(new RoundRobinPairing(), notifier, reporter).run(players);

players.forEach((p) => (p.points = 0));

console.log("\n── Swiss ────────────────────────────────────────");
new TournamentManager(new SwissPairing(), notifier, reporter).run(players);