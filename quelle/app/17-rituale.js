/* ---------- Rituale: Checklisten für Stundenbeginn und Stundenende ---------- */
const Rituale = {
  list: Store.get('rituale', null) || [
    { id: 'beginn', name: 'Stundenbeginn', min: 2, items: ['Mein Material liegt auf dem Tisch', 'Das Handy ist in der Tasche', 'Die Hausaufgaben liegen bereit', 'Ich sitze an meinem Platz und bin leise'] },
    { id: 'ende', name: 'Stundenende', min: 3, items: ['Die Hausaufgaben sind notiert', 'Arbeitsblätter sind eingeheftet', 'Mein Platz ist aufgeräumt', 'Der Stuhl ist angeschoben'] },
  ],
  done: {}, cur: Store.get('rituale.cur', 'beginn'),
  save() { Store.set('rituale', this.list); },
};
bus.on('data', () => { Rituale.list = Store.get('rituale', null) || Rituale.list; });
