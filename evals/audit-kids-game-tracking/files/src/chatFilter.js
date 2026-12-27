// Hides messages with adult or violent content from players under 18.
export function visibleMessages(messages, player) {
  const minor = (Date.now() - new Date(player.dob)) / 31557600000 < 18;
  return minor ? messages.filter(m => !m.flags.includes('adult') && !m.flags.includes('violence')) : messages;
}
