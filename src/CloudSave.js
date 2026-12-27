const LEASE_MS = 10000;

// One player's save in the artifact's own database, private to the account that is signed in.
// Every method throws when the database cannot be reached.
export class CloudSave {
  // Null wherever there is no such database: another web host, signed out, or not allowed.
  static async open() {
    const { claude } = globalThis;
    if (!claude?.use) return null;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = await user?.id();
    return db && id ? new CloudSave(db, id) : null;
  }

  constructor(db, id) {
    const mine = db.collection(`data/users/${id}`);
    this.record = mine.doc('save');
    this.turn = mine.doc('turn');
    this.holder = crypto.randomUUID();
  }

  async read() {
    const snap = await this.record.get();
    if (snap.metadata?.fromCache) throw new Error('This is an old copy, not what is stored now');
    return snap.data() ?? null;
  }

  // Stores the record only if the one there now is in `known`, so that progress this device has
  // not seen is never written over. Otherwise returns that unseen record. The lease keeps two
  // devices from both passing the check at once.
  async write(record, known) {
    const { acquired } = await this.turn.acquire({ holder: this.holder, ttlMs: LEASE_MS });
    if (!acquired) throw Object.assign(new Error('Another device is saving'), { busy: true });
    const until = Date.now() + LEASE_MS / 2, there = await this.read();
    if (there && !known.includes(there.rev)) return there;
    if (Date.now() > until) throw new Error('This took too long to be sure nothing changed');
    await this.record.set(record);
    return null;
  }

  watch(changed, lost) {
    return this.record.onSnapshot(snap => {
      if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) changed(snap.data() ?? null);
    }, lost);
  }
}
