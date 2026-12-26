// Forms of English words that no ending tells, because WordNet lists only the first form of each word. A line is the word that is
// looked up and then its other forms. The regular ones (`-s`, `-ed`, `-ing`) are found by `formsToTry` of `core.lookup`.

const LINES = `
be am is are was were been being
have has had
do does did done
go goes went gone
arise arose arisen
awake awoke awoken
bear bore borne born
beat beaten
become became
beget begot begotten
begin began begun
behold beheld
bend bent
bereave bereft
beseech besought
bid bade bidden
bind bound
bite bit bitten
bleed bled
blow blew blown
break broke broken
breed bred
bring brought
build built
burn burnt
buy bought
catch caught
choose chose chosen
cleave clove cloven cleft
cling clung
come came
creep crept
deal dealt
dig dug
draw drew drawn
dream dreamt
drink drank drunk
drive drove driven
dwell dwelt
eat ate eaten
fall fell fallen
feed fed
feel felt
fight fought
find found
flee fled
fling flung
fly flew flown flies
forbid forbade forbidden
foresee foresaw foreseen
forget forgot forgotten
forgive forgave forgiven
forsake forsook forsaken
freeze froze frozen
get got gotten
give gave given
grind ground
grow grew grown
hang hung
hear heard
hide hid hidden
hold held
keep kept
kneel knelt
know knew known
lay laid
lead led
lean leant
leap leapt
learn learnt
leave left
lend lent
lie lay lain lying
light lit
lose lost
make made
mean meant
meet met
mistake mistook mistaken
mow mown
overcome overcame
pay paid
prove proven
rend rent
ride rode ridden
ring rang rung
rise rose risen
run ran
saw sawn
say said
see saw seen
seek sought
sell sold
send sent
sew sewn
shake shook shaken
shear shorn
shine shone
shoe shod
shoot shot
show shown
shrink shrank shrunk
sing sang sung
sink sank sunk
sit sat
slay slew slain
sleep slept
slide slid
sling slung
slink slunk
smell smelt
smite smote smitten
sow sown
speak spoke spake spoken
speed sped
spell spelt
spend spent
spill spilt
spin spun span
spit spat
spoil spoilt
spring sprang sprung
stand stood
steal stole stolen
stick stuck
sting stung
stink stank stunk
stride strode stridden
strike struck stricken
string strung
strive strove striven
swear swore sworn
sweep swept
swell swollen
swim swam swum
swing swung
take took taken
teach taught
tear tore torn
tell told
think thought
throw threw thrown
thrive throve
tread trod trodden
undergo underwent undergone
understand understood
undertake undertook undertaken
wake woke woken
wear wore worn
weave wove woven
weep wept
win won
wind wound
withdraw withdrew withdrawn
withhold withheld
withstand withstood
wring wrung
write wrote written
man men
woman women
gentleman gentlemen
child children
foot feet
tooth teeth
goose geese
mouse mice
louse lice
ox oxen
die dice
penny pence
brother brethren
axis axes
basis bases
crisis crises
thesis theses
oasis oases
analysis analyses
hypothesis hypotheses
phenomenon phenomena
criterion criteria
datum data
medium media
stratum strata
bacterium bacteria
larva larvae
formula formulae
nucleus nuclei
fungus fungi
cactus cacti
radius radii
appendix appendices
index indices
good better best
well better best
bad worse worst
ill worse worst
far farther farthest further furthest
little less least
many more most
much more most
old elder eldest
`;

/** The other forms, by the word that they lead to. */
export const IRREGULAR_FORMS: ReadonlyMap<string, readonly string[]> = new Map(
  LINES.trim()
    .split("\n")
    .map((line) => {
      const [word = "", ...forms] = line.split(" ");
      return [word, forms] as const;
    }),
);
