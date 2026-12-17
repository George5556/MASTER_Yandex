export interface ModCommand {
  id: string;
  title: string;
  description?: string;
  category: "atelier" | "playback" | "appearance" | "system";
  hotkey?: string;
  run: (payload?: unknown) => void | Promise<void>;
}

export class CommandRegistry {
  private commands = new Map<string, ModCommand>();

  register(command: ModCommand): void {
    this.commands.set(command.id, command);
  }

  list(): ModCommand[] {
    return Array.from(this.commands.values());
  }

  get(id: string): ModCommand | undefined {
    return this.commands.get(id);
  }

  async execute(id: string, payload?: unknown): Promise<boolean> {
    const command = this.commands.get(id);
    if (!command) return false;

    try {
      await command.run(payload);
      return true;
    } catch (error) {
      console.error(`[ModCore] Command "${id}" failed:`, error);
      return false;
    }
  }
}
