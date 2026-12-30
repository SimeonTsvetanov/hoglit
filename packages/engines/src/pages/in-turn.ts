// Works that wait for each other.

/** Does one thing after another, so that two turns that are asked for at once both count. */
export function createQueue(): <Answer>(work: () => Promise<Answer>) => Promise<Answer> {
  let last: Promise<unknown> = Promise.resolve();
  return (work) => {
    const answer = last.then(work);
    last = answer.catch(() => undefined); // it is told to who asked for it
    return answer;
  };
}
