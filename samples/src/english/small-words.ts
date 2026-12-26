// The small words of English: WordNet has only nouns, verbs, adjectives and adverbs. What is said of these is written for this app.

const LINES = `
the | article | names one that is already known, or the only one there is
a, an | article | one of several, not a certain one
and | conjunction | joins two words or sentences: also, then
or | conjunction | names another possibility
but | conjunction | joins something different or unexpected; as a preposition: except
nor | conjunction | and also not
if | conjunction | on the condition that; whether
unless | conjunction | except if
although, though, tho | conjunction | in spite of the fact that
because | conjunction | for the reason that
since | conjunction | from that time on; because
while, whilst | conjunction | during the time that; although
until, till | conjunction | up to the time that
lest | conjunction | so that something does not happen; for fear that
whereas | conjunction | while on the other hand
whether | conjunction | if one thing or another is so
than | conjunction | names what something is compared with
that | pronoun | the one over there or already spoken of; as a conjunction it begins what is said, thought or meant
this | pronoun | the one here, or just being spoken of
these | pronoun | more than one of what is here; the plural of "this"
those | pronoun | more than one of what is there; the plural of "that"
of | preposition | belonging to, made from, or about
to | preposition | in the direction of, as far as; before a verb it makes its first form
from | preposition | names where or when something begins, or who gives it
with | preposition | together with, having, or by means of
without | preposition | not having; when something does not happen
at | preposition | names a place, a moment or an aim
by | preposition | beside; not later than; names who does something or how
for | preposition | meant to be given to or used by; during; because of
into | preposition | to the inside of
onto, unto | preposition | to a place on; to
upon | preposition | on; as soon as something has happened
among, amongst | preposition | in the middle of several; one of
amid, amidst | preposition | in the middle of
between | preposition | in the space or the time that parts two
beneath | preposition | under
beside | preposition | at the side of
besides | preposition | in addition to; apart from
beyond | preposition | on the far side of; more than
against | preposition | touching; opposed to
towards, toward | preposition | in the direction of
within | preposition | inside; before the end of
throughout | preposition | in every part of; from the beginning to the end of
during | preposition | in the course of
despite | preposition | without being stopped by
concerning | preposition | about
i | pronoun | the person who speaks or writes
me | pronoun | the person who speaks, as the object: "she saw me"
my, mine | pronoun | belonging to me
myself | pronoun | me and nobody else; the same person as "I"
you, ye | pronoun | the person or the people spoken to
your, yours | pronoun | belonging to you
yourself, yourselves | pronoun | you and nobody else
he | pronoun | the man, boy or male animal spoken of
him | pronoun | the object form of "he"
his | pronoun | belonging to him
himself | pronoun | him and nobody else
she | pronoun | the woman, girl or female animal spoken of
her | pronoun | the object form of "she"; belonging to her
hers | pronoun | the one or ones belonging to her
herself | pronoun | her and nobody else
it | pronoun | the thing, animal or matter spoken of
its | pronoun | belonging to it
itself | pronoun | it and nothing else
we | pronoun | the person who speaks together with others
us | pronoun | the object form of "we"
our, ours | pronoun | belonging to us
ourselves | pronoun | us and nobody else
they | pronoun | the people or things spoken of; also one person whose sex is not named
them | pronoun | the object form of "they"
their, theirs | pronoun | belonging to them
themselves | pronoun | them and nobody else
thou | pronoun | an old word for "you", said to one person
thee | pronoun | the object form of "thou"
thy, thine | pronoun | an old word for "your" or "yours", said to one person
thyself | pronoun | an old word for "yourself"
who | pronoun | which person; begins what is said of a person
whom | pronoun | the object form of "who"
whose | pronoun | belonging to whom
which | pronoun | what one of several; begins what is said of a thing
what | pronoun | which thing; that which
whoever, whosoever | pronoun | any person who; no matter who
whatever, whatsoever | pronoun | anything that; no matter what
whichever | pronoun | any one that; no matter which
somebody, someone | pronoun | a person who is not named or not known
something | pronoun | a thing that is not named or not known
anybody, anyone | pronoun | any person at all
anything | pronoun | any thing at all
everybody, everyone | pronoun | every person
everything | pronoun | every thing; all of it
nobody | pronoun | no person
none | pronoun | not one; not any
ought | verb | says that something would be right or can be expected
shall | verb | says that something will happen, or that it has to
should | verb | says that something would be right; the past of "shall"
would | verb | says what happens on a condition, or often happened; the past of "will"
could | verb | was able to; says that something is possible; the past of "can"
might | verb | says that something is possible; the past of "may"
must | verb | is obliged to; is almost certainly so
whence | adverb | an old word for "from where"
whither | adverb | an old word for "to where"
thither | adverb | an old word for "to that place"
hither | adverb | an old word for "to this place"
wherefore | adverb | an old word for "why" or "for which reason"
where | adverb | in or to what place
when | adverb | at what time; at the time that
why | adverb | for what reason
how | adverb | in what way; to what degree
ere | conjunction | an old word for "before"
o'er | preposition | "over", as poems write it
`;

/** A small word, other words of the same meaning, its part of speech and what it means. */
export interface SmallWord {
  readonly words: readonly string[];
  readonly part: string;
  readonly text: string;
}

/** The small words. Where WordNet has the same word with another meaning, both are shown. */
export const SMALL_WORDS: readonly SmallWord[] = LINES.trim()
  .split("\n")
  .map((line) => {
    const [words = "", part = "", text = ""] = line.split(" | ");
    return { words: words.split(", "), part, text };
  });
