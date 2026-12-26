export const MESSAGE_HOUR = 21;
/** Today at 21:00, if there is something to report and that time is still ahead. */
export function nextMessageDate(hasSomething: boolean, now: Date): Date | undefined {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), MESSAGE_HOUR);
  return hasSomething && t > now ? t : undefined;
}
