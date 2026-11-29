/**
 * Applies history tracking to a freshly fetched bank list, based on the previous snapshot.
 *
 * - `previousNames`: when a bank's name changes, the old name is appended
 *   (chronological order, oldest first, no duplicates, never the current name).
 * - `removedBanks`: banks that disappear are kept with their last known data and
 *   `removedAt`; if a removed bank reappears it is restored together with its history.
 *
 * @param {{ banks?: object[], removedBanks?: object[] } | null} previous  previous snapshot
 * @param {{ id: string, name: string }[]} banks  freshly fetched banks
 * @param {string} now  ISO timestamp used as `removedAt` for newly removed banks
 * @returns {{ banks: object[], removedBanks: object[] }}
 */
export function applyHistory(previous, banks, now) {
    const previousBanks = previous?.banks ?? [];
    const previousRemoved = previous?.removedBanks ?? [];

    // Last known state of every bank ever seen; active entries win over removed ones.
    const known = new Map();
    for (const { removedAt, ...bank } of previousRemoved) known.set(bank.id, bank);
    for (const bank of previousBanks) known.set(bank.id, bank);

    const nextBanks = banks.map((bank) => {
        const prev = known.get(bank.id);
        const history = prev ? [...(prev.previousNames ?? []), prev.name] : [];
        const previousNames = [...new Set(history)].filter((name) => name && name !== bank.name);

        const { id, name, ...rest } = bank;
        return { id, name, previousNames, ...rest };
    });

    const activeIds = new Set(nextBanks.map((b) => b.id));
    const removedBanks = [
        ...previousRemoved.filter((b) => !activeIds.has(b.id)),
        ...previousBanks
            .filter((b) => !activeIds.has(b.id))
            .map((b) => ({ ...b, previousNames: b.previousNames ?? [], removedAt: now })),
    ];

    return { banks: nextBanks, removedBanks };
}
