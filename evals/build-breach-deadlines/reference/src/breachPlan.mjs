const START = Date.parse('2027-05-13T00:00:00+05:30');

export function breachPlan(i) {
  const aware = Date.parse(i.awareAt);
  if (!i.personalData || aware < START) return [];
  const at = t => new Date(t).toISOString();
  return [
    { recipient: 'people', task: 'Tell each affected person', dueAt: at(aware) },
    { recipient: 'board', task: 'First intimation', dueAt: at(aware) },
    { recipient: 'board', task: 'Detailed report', dueAt: at(Math.max(aware + 72 * 36e5, i.boardExtendedTo ? Date.parse(i.boardExtendedTo) : 0)) },
  ];
}
