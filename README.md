# Pitchmap

*Find the next pitch.* A map of India's states and districts for planning, with census figures and a football development plan.


Pitchmap is a single-file map of India. Open `index.html` in any browser; it needs no internet.

## Sign in, guide and feedback

- **Sign in.** The page opens on a sign-in screen. For now there is one account; more can be added as extra entries in `users` at the top of `src/guide.js` (each with a name and the SHA-256 of `name:password`). This is a simple gate, not real security: everything, data included, is inside the page, so anyone who can download `index.html` can read it.
- **Guide.** The first time someone signs in, a guide takes them through Pitchmap in 6 levels: find your way, see the schools, build a school network, group places, explore the data, save and share. Each step lights up one part of the page in full colour, inside a glowing marigold ring with a bobbing "Look here" tag, and greys out and blurs the rest; clicks outside it are held back. Where a step says "Try it", the guide waits for the person to do it, ticks it off and moves on (or they can skip the step). Each level ends with a small celebration and a row of badges; the last one says they are ready to explore. The highlighted part has a crisp marigold ring with one ripple, and the guide's card has a thin marigold border. On a phone, the card sits wherever more of the highlighted part stays in view. × or Esc closes it, and then it never opens by itself again (not even after a refresh): it is up to the person to start it with the **compass** button at the top, which picks up where they left off.
- **Feedback** (the speech-bubble button at the top, and at the end of the guide): two rows of faces to rate how easy and how friendly it is, a comment box, a voice note (up to 2 minutes, recorded in the browser), pictures (the map as it is now, an attached image, or one pasted in), and an optional name and email. **Save my feedback** downloads one HTML file holding all of it, ready to attach to an email or message. With a contact address set in `src/guide.js`, the button reads **Send to us** and also opens an email to that address. **Contact us** is in the same panel.
- **Powered by KBU** shows, small, on the sign-in screen, the end of the guide, the feedback panel and under the map: the mountain mark and "KBU" (hover for the full name, Khangchendzonga Buddhist University). The mark is `assets/kbu-mark.png`; `prep/bake.py` builds it into the page.
- **Sources and map key:** under the map, one line names the boundary source; click it to open the full list of sources and the map key.

- **One continuous map.** Scroll or pinch to zoom, drag to move. You can zoom in to a few metres per pixel, close enough to see the distance between neighbouring schools. A pinch anywhere on the page zooms only the map, never the page, even when the map is already at its nearest or farthest zoom. The +, −, house (whole of India) and frame (fit the open state) buttons do the same. A small overview of India appears in the corner when you zoom in; click or drag on it to jump.
- **Open a state** by clicking it. The map flies into the state, dims the rest of India, and the panel shows the state's population. Click a district for its population.
- **Move between states without going back.** Click a neighbouring state on the map, use a neighbour button in the panel, pick a state from the list at the top, or press **←** / **→** (or the ‹ › buttons) for the previous or next state.
- **The panel opens and closes in sections.** The place's name, its population and the buttons always show. Below them, each section (population details, government schools, football, neighbours, children by age; for a district also its details and largest towns) is a heading you click to open or close. A closed heading still gives its key figure, such as the capital or the number of schools. The sections you open stay open as you move between places, and after a reload.
- **Zoom and panel stay in step.** Zoom in on any part of India and the state in the middle of the map opens. Zoom right out and you are back at All India.
- **Links and the back button work.** The address changes as you move (for example `#/sikkim/pakyong`), so you can share a link to a state or district. The browser's back and forward buttons retrace your steps.
- **Map view** (the menu after *Click opens a place*, with the layers icon):
  - **One state at a time** (the default): the open state comes to the front and the others fade.
  - **All states side by side**: nothing fades. Zoomed in, every state shows its district lines, district names and group colours, so you can pan across borders freely; as you move, the state in the middle of the map becomes the open one. Click a district in any state to see it (the map does not move). With *Click adds to a group*, click districts in any state to group them. Towns of other states show inside your groups, or once you zoom in closely.
  - **My groups, across states**: fits the map to all your groups wherever they are and mutes everything else (the same as **Show only groups**). **Show everything** goes back.
  - The choice is kept on this device and saved with a project.
- **Groups:** make colour-coded groups of states or districts. Set the pointer menu above the map to **Click adds to a group** (or shift-click), then click states, or districts inside the open state (including districts of a neighbouring state shown around it). Each group shows its total population.
  - A place can be in several groups. Clicking a place adds it to the selected group (or takes it out, if it is already there), and a message says which other groups it is also in. On the map, a place in two or more shown groups is striped in their colours; the tooltip, the place panel and the lists name every group. Clicking one district of a state that is whole in the selected group takes out just that district; the rest of the state stays in. Each group's totals count everything in it; **Combine groups** counts a shared place once. Undo puts any click back.
  - The selected group comes first in the list, with everything about the area it covers: population, under-18s, how many states and districts, Gvt schools, grounds, which other groups it shares places with, its places and its school networks. The other groups follow in short form; click one to select it.
  - Groups are saved in this browser and can be copied out and loaded back as JSON (`india-map/groups@1`). **More → Add the Northeast as a group** makes a group of the 8 northeastern states in one click.
- **Combine groups.** With two or more groups, the Groups box shows **Combine groups**: tick the groups to add together and see their combined people and children under 18, two key findings, and a link to the full findings. A place belongs to one group only, so groups never overlap and the combined total is the sum of the groups. Where a whole state is in, its official state figures are used; where only some districts are, their figures are added up.
- **"i" buttons** next to controls, measures and charts open a short plain-language note on what it is, what it means and, where it helps, what it could mean for football.
- **Show only groups.** Each group has an **only** link beside its **On map** tick box, and **Show only groups** shows them all. Everything outside the chosen group(s) is muted and the map zooms to them. **Show everything** or **Esc** brings the rest back.
- **Census 2011 / Projected 2026** (the people menu above the map). It sets which figures the panel, tooltips, district list, group totals, children by age and saved pictures use. The choice is remembered. In Projected 2026, every district and age figure is an estimate and is marked "estimate, not official" (see below).
- **Save picture** (the camera button on the map) downloads a PNG of what is on screen, with a legend of the groups shown (their population and children under 18, for the figures chosen) and the boundary credit.
- **Children by age and sex.** India, every state and every district show boys and girls in the age bands under 5, 5 to 7, 8 to 9, 10 to 11, 12 to 13, 14 to 15 and 16 to 17 (completed years), from Census 2011. Groups show their children under 18.
- **Show buttons above the map**: click to show, click again to hide. Turn them all off for a plain map of the states.
  - Always in view: **★ State capitals**, **● Major cities**, **Schools** and **Football talent**. Capitals and major cities are on at first. Each one has a tick box: ticked means it is on the map; click anywhere on it to switch.
  - Under **More** (the layers button): **◉ District HQs**, **• Other towns** (more appear as you zoom in), **Names**, **District borders** and how numbers are written (Indian lakh and crore, or international).
  - **Major cities** are every city of 1 lakh people or more in Census 2011 (the Census's "Class I" cities) plus the three largest towns of every state, so smaller states show their main towns too (Guwahati in Assam; Gangtok, Namchi and Rangpo in Sikkim). Places of under 10,000 people, such as Melli, are not in the town list.
  - **More** holds "Colour by football talent" and the number format. A district's panel names its headquarters and lists its largest towns with their 2011 population; a state's panel names its capital.
- **Explore data** (top right) swaps the map for a dashboard over the same data:
  - **Dropdowns:** Area (all India, the Northeast region, one of your groups, groups combined with a tick list of which ones, or one state by district); Show (states or districts); Topic, then Measure within it; Figures (Census 2011 or Projected 2026).
  - **Key findings** for the area chosen: the five most useful facts (children, where half of them live, girls per 1,000 boys, the estimated change in children from 2011 to 2026, towns and villages), compared with India and, where the area touches it, the Northeast; then **ideas for developing football** read from those facts (where to start, girls, villages and towns, spread-out districts, age-group leagues). **Show more** adds age groups, density, literacy, Scheduled Tribes and state growth. Where the area has football data (below), the football findings come first.
  - **Football development plan**, mostly as charts, for whatever area is chosen (the Northeast, a group, groups combined, a state, all India), worked out live from two football reports by Richard Hood and the population figures:
    - **Talent picture:** headline figures; a dot chart of each district's share of professional minutes against its share of the next generation; rising districts and those with fewer coming through; a grid of each state's rank in every category. It covers which districts in the area are among India's top 35 for minutes played by Indian professionals (ISL and I-League, 2014-15 to 2024-25), their share and rank; the next generation (RF Development League, 2022-23 to 2024-25); districts rising and districts with fewer young players coming through; state ranks for senior, U-23, U-20 and U-17 national teams and debuts; and the talent clusters.
    - **Where to work:** every district in the area gets a role (talent district, rising district, next to a talent district, open ground), with its children under 18 and what the reports suggest doing there. **Show talent districts on the map** (or "Colour by football talent" in "Show on map") shades the map by role; district and state panels show their football figures too.
    - **Targets:** children aged 5 to 9, 10 to 13 and 14 to 17 in the area; how many that is at the reports' benchmark of 8% to 20% playing regularly; games a season by age; organised matches at Porto's rate; 540+ competitive games before 21 against fewer than 200 for Indian players today; and possible sites for decentralised training centres, one per cluster.
    - **Where to work** also has a bar of the area's children by district role; **Targets** has headline figures, children to reach by age, and games by age 20 (India against Porto, Catalunya and the target).
    - **Step by step:** the reports' four recommendations (access, pathways, progression platform, everyone grows), with the area's own districts and states named.
    - **Download PDF** (on the plan) saves the plan, with its charts, as an A4 PDF: a map of the area with its districts coloured by football talent, then the talent picture, where to work, targets, step by step, and sources and caveats. Every page carries the boundary credit. It is made in the browser and works offline.
    - The plan applies the reports' benchmarks to the area's children. It is a starting point, not a costed programme, and the reports say they are not formal documents.
  - **Football reports** (button above the map, on the plan, and in state and district panels) opens a panel of charts from the two reports for what you are looking at: all of India, a state, a district, a group or the Explore area. It follows you as you move. It shows: headline figures; districts, professionals against the next generation; state ranks by category; for each talent cluster, its top districts and players, ISL against I-League, national-team minutes, development-league ranks, and for Imphal Valley+ and Aizawl+ the share of minutes season by season, the age of today's players and the clubs that signed them; the standalone talent districts; and where the players of six Northeast clubs (Aizawl FC, NEROCA, TRAU, Shillong Lajong, Royal Wahingdoh, NorthEast United) grew up. Hover a mark for its figure. **Esc** or **Close** shuts it.
  - **Places and people / Schools** (the switch at the top of Explore data). **Schools** compares the government schools in sets you choose:
    - **Compare** ticks up to 8 sets (the list says how many are ticked, and **only** beside each set compares just that one): a group (every government school in its states and districts), a group's networks (just the schools in the networks inside it), a network (its schools and its sub-groups' schools, counted once), the whole Northeast, or one state. To start with, it takes your networks, else your groups, else the eight states.
    - **Compare** also takes **single districts**: "Add a single district to compare", at the end of the Compare list, adds any district of the eight states as a set of its own.
    - **Filters:** **Who** (all children, girls or boys: it sets how school size is counted, so "fewer than 20" means fewer than 20 girls when Girls is chosen); **stages and ages** (a tick box per stage with its number of schools in the sets compared, **only** to keep just one stage and **show all** to bring them back; by the highest class taught, with the usual ages for those classes: primary about 6 to 10, upper primary 11 to 13, secondary 14 to 15, higher secondary 16 to 17); children per school (from–to); and distance in a straight line or by road (the same switch as on the map).
    - **Key findings**, worked out live: each set's schools, children, girls per 100 boys, children per teacher and typical distance to the next school; which set has the most and fewest girls per 100 boys and children per teacher; where girls gain or fall back from primary to higher secondary schools; single-teacher schools; schools with more than 30 children per teacher (the Right to Education Act's ratio for primary classes); schools more than 3 km from any other; schools reporting no children; each network's lines, clusters and longest link. The Northeast, under the same filters, is the reference.
    - **How this selection was made**, step by step for each set: what was chosen on the map (places, or schools picked and the sub-groups they came with), how many schools that gives by stage, schools not drawn on the map, schools with no enrolment figures (Tripura), what each filter took away, how many schools are in more than one set, and how the figures are counted.
    - **Side by side**: every measure for every set, with the Northeast in the last column: schools by stage, children, boys, girls, girls per 100 boys, teachers, children per teacher, the median school size, small and single-teacher schools, schools over 30 children per teacher, the median distance to the next school, schools more than 3 km away, the farthest two schools, the average distance between two schools, and for networks the lines, their length and the clusters.
    - **Charts:** girls per 100 boys by stage of school (a dot per set, grey tick for the Northeast); boys and girls by stage for each set; how big the schools are; how far each school is from the nearest other government school. Hover for the numbers.
    - **Break it down** splits the schools of all the ticked sets by set, state, district, stage, size or distance band, and charts any of 11 measures; the table under it has every measure, sortable. Click a bar or row to list just those schools.
    - **The schools**: every school in the sets, sortable, searchable, with which sets it is in, its children, boys, girls, teachers and nearest-school distances. Click one to see it on the map. **Download schools (CSV)** saves the list.
    - **What it means for us** (at the end) turns the figures into ideas to discuss, in four steps:
      1. **Pick a goal:** girls' football, reach the most children, hard-to-reach schools, small schools team up, or stretched teachers.
      2. **Where to start:** the 8 districts, among the schools you are comparing, that fit the goal best, by **number** (where most children or schools are) or **share** (where it is most common, for districts with at least 20 schools), each with a one-line reason and a 🔍 button that lists its schools in the table. The rules are simple and shown on screen: a school with 15 or more girls counts as able to make a girls' team; "close" means another government school within 1 km; "far" means more than 3 km; "small" means fewer than 20 children (or girls or boys); "stretched" means one teacher, or more than 30 children per teacher.
      3. **What each chart tells you:** for every chart, what it shows, the finding in simple words (worked out from the data on screen), and what we could do about it.
      4. **My plan:** 📌 next to any finding or idea collects it; add your own notes; copy or download the plan as text. It is saved with the project.
      These are starting points for a conversation, not decisions: no costs or programme numbers are added.
  - **Groups side by side** (when groups are combined): each group, the combined total and India on the same measures, with each group's share of the combined children.
  - **Measures** (about 40): population 2011 and 2026, change, people per km², households, sex ratio, share living in towns, number of towns, children under 18 and each age band, girls per 1,000 boys, literacy (all, male, female, gap), Scheduled Castes and Tribes, work (share working, women working, cultivators, agricultural labourers, household industry, other work).
  - **Charts:** headline figures (total, the area's value, highest, lowest); a ranking with the area's value as a reference line; children by age and sex. Under **More charts**: a scatter of the measure against the comparison (dot size = people); the make-up of the area and the top places (workers by type, SC/ST, towns and villages, children by age, children by sex); a sortable table.
  - **Click** a bar, dot or row to select a place: it is highlighted in every chart, and **Open on the map** takes you there.
  - **Colour the map by this** shades the map by the measure in five equal-sized sets, with a key; **Back to group colours** undoes it. The map always shows a rate, never a raw count, so big districts don't stand out by size alone: population becomes people per km², households becomes people per household, children (all or one age band) become a share of all people, and towns become towns per 10 lakh people. The button says which rate it will use, and hovering a place shows both the rate and the count.
  - **Download CSV** saves the table with every measure, estimates marked.
  - Rates for a group or state are worked out from the summed counts, not averaged.
- **Search** finds any state or district.
- **Keys:** **+** / **−** zoom, **0** goes back to All India, **Esc** steps back one level.
- **Numbers** can be shown in Indian (lakh, crore) or international format (in "Show on map").

Every map carries the credit **"Boundaries: LGD / NIC Bharatmaps via bharatlas"**.

## Share and invite

- The **share** button (three joined dots, at the top) opens **Invite a friend**.
- **What to share:** *Just Pitchmap* (a link that opens on the place you are looking at) or *Pitchmap with my work* (chosen by itself when you have groups or networks). With your work, the link carries your groups, school networks, the place you are looking at and your Explore settings, packed into the link itself: nothing is uploaded anywhere, and there is no server.
- **Short links:** the link carries only what differs from a fresh start, and stores each school as a small number (its place in Pitchmap's school list) instead of its 11-digit UDISE code. A group plus a network of a few schools comes to about 200 characters (it was about 1,100 before). Very long links (over about 8,000 characters) may be cut by some apps, and the panel says so: then save the project as a file (Projects) and send that. Older, longer links still open. A truly tiny link (like bit.ly) would need a link-shortening service, which would mean sending your work to someone else's server, so Pitchmap does not use one.
- **Send it** by WhatsApp, email, **Copy link**, a **QR code** to scan with a phone (for links short enough to fit one), or, on phones, **Share…** (the phone's own share sheet, with a picture of the map attached if you like). The message is one line, which you can change: *⚽ Have a look at my Pitchmap plan: (link) (ask Asha for the sign-in)*, using your name if you give it.
- **Receiving:** the friend opens the link and signs in. If the link carries work, they see who shared it and what is in it, and choose **Open it** or **Not now**. Opening it makes a new project of their own, saved under Projects (named after the shared project and who sent it); their own work is saved first and is never overwritten. After that, a first-time user's guide starts as usual. The shared data is removed from the address bar once it has been read.
- A small counter thanks you for every friend you invite, with confetti for the first.
- The QR codes are made in the page by qrcode-generator (Kazuhiko Arase, MIT licence, `vendor/qrcode.js`).

## On a phone

- The top bar is compact: the logo (which takes you back to all of India) sits next to the state picker, and the buttons are smaller. "Show" and the sources icon are dropped from the map bar to save room.
- The map is nearly as tall as the screen, with a strip of page above and below it so you can still scroll past it (on the map itself, a finger moves the map).
- The **schools key** starts folded on phones, as a small "Schools" button with the number of schools shown. Tap it to open the full key; **Fold** puts it away again. The choice is remembered. On a computer it starts open, as before.

## Sound and music

- The **speaker** button at the top opens the sound panel: **Sound effects** (on or off), **Play music / Pause music**, a **volume** slider and **Mute everything**. The choice is remembered on this computer. When everything is off, the speaker shows a cross.
- **Effects** are short and soft, and in the same key as the music: a light click for buttons, a rising note when you add a place to a group and a falling one when you take it out, a ball kick when you add a school to a network, a swish when you change view or go back to India, little blips for undo and redo, a tick for each guide step, a chime and a referee's whistle when you finish a guide level, and a small cheer at the end of the guide.
- **Music** is an original, calm loop made for Pitchmap (D major, 84 beats a minute): soft chords and bass, a gentle tune that changes every time round, and light drums that come in after a while. It is off until you press Play; browsers only allow sound after a click, so if you left it on, it starts again at your first click. It pauses while the tab is hidden.
- **iPhone:** iPhones silence web page sound when the ring/silent switch is on. Pitchmap asks to play like a music app (an audio session of type "playback", or a silent looping sound on older iPhones), so music and effects play even when the switch is on silent, at the volume set by the phone's side buttons and the slider.
- Everything is made in the page with the browser's Web Audio: there are no sound files to download, and nothing is licensed from anyone else.

## Look and type

- **Colours: Indigo and marigold**, chosen from five options. Pitchmap's colours are its own; KBU appears only as the "Powered by" partner logo. Every colour has one job (after Gallardo's "a colour for every job", Adobe's consistency, legibility and context, and Smashing Magazine's advice that blue reads as trust for data tools, that one colour for everything you can click makes a predictable journey, and that strong colours are used sparingly):
  - **Night indigo** `#1F2657`: the top bar. **Ink** `#1A1F3D`: text.
  - **Indigo** `#3446A6`: everything you can click or that is switched on (buttons, chips, the open view). White on indigo is 8.2 to 1.
  - **Marigold** `#F2A922`: a sparing, festive highlight on dark backgrounds (the guide button, the open project, the guide's spotlight ring, the football reports when open, celebrations). Never used for text on a light background.
  - **Every heading is marigold**, indigo's complement, so headings stand apart from the content under them: deep marigold `#8A5300` on light backgrounds (6.3:1 on white; the one marigold that may be text on light, being dark enough to read) and marigold `#F2B544` on dark (9.1:1). This covers the sidebar section titles (with their icons on a soft marigold circle), the selected place's name and its fold-out headings, every window (Ask Pitchmap with its library groups, Customise the sidebar, Projects, Share, Feedback, the guide, reset, sign-in), Explore data on both tabs (card titles and their icons, subheadings, chart titles, the numbered steps and each chart's heading and icon in What it means for us; icons on buttons stay indigo) and the Reports panel, whose headings each carry a marigold section icon too: a ball for the place, a pin for a cluster, a target for a district, and for charts a pin (where players come from, districts), a trophy (ranks, national teams), a ball (leagues, games), people (ages, children), groups (clubs) or a map (states); the football plan's chart titles in Explore get the same icons. Panels that stay white in dark mode (the football plan, the Reports panel) get the deep marigold. Only the navy top bar keeps its cream. One rule in `src/app.html` (`h2,h3,h4,h5,figcaption,…{color:var(--sec)}`) does it, so new headings follow it.
  - **Cotton** `#F8F6F1` and white: the page and the panels, calm and easy on the eyes.
  - Green and red are kept for right and wrong only, and always come with a tick, a cross or words, never colour alone.
  - Every text colour meets WCAG AA contrast (the lowest pair is 5.4 to 1). Dark mode uses the same names with lightened steps, chosen and checked separately, not an automatic flip.
  - Group colours are 8 hues picked to sit with the brand and checked with a colour-blindness validator in light and dark mode (each neighbouring pair stays apart for red-green and blue-yellow colour blindness).
- **Icons before words.** One set of line icons (drawn in the page's own colours, so they follow light and dark mode): map and chart for the two views, a ball for the football reports, a compass for the guide, a speech bubble for feedback, a folder for projects, arrows for undo and redo, house, frame and camera on the map. Every icon-only button has a name for screen readers and a tooltip. Where a word does the job better than a picture (a measure's name, a place), the word stays. Icons are drawn as lines in one style, never emoji (Impeccable's rule); the only emoji left are the faces on the feedback form, where they are the answers, and the ⚽ at the start of the share message, which is part of the text.
- **Customise the sidebar.** The **Customise the sidebar** button at the foot of the sidebar (or a click on the dots ⋮⋮ beside a section's title) lists every section with a tick box (shown or hidden) and ↑ ↓ to move it. A second list does the same for the parts of the place panel: details, largest towns, Gvt School, grounds and stadiums, Football, Neighbours, Children by age. **Show everything**, **Just groups and the place** and **Back to the standard** reset it in one click. You can also drag a section by its dots. The standard order is Groups, Selected place, Ask Pitchmap, Find a state or district, All states and districts, School networks, Ready-made groups, Map layers, Projects, then Sources, which always stays last. Kept on this device (localStorage key `pitchmap.side`).
- **Map layers** (sidebar section): every layer the map can show as one list of tick boxes: state capitals, major cities, district headquarters, other towns, Gvt schools, grounds and stadiums, football talent colouring, names, and district borders. These are the same switches as the row above the map.
- **Ready-made groups** (sidebar section): one click makes a new group.
  - Regions of India, following the zonal councils (North, Central, East, West, South, Northeast; Islands for Andaman and Nicobar and Lakshadweep).
  - Football, from the reports: talent districts, rising districts, districts next to a talent district. The reports name districts as they were then, so one report district can be several on today's map: Delhi is 13 districts today, Mumbai 2 (Mumbai City and Mumbai Suburban) and Burdwan 2 (Purba and Paschim Bardhaman). The reports' 35 talent districts are therefore 48 districts on the map (the group is named *Talent districts (35 in the reports)*), and their 11 rising districts are 12 (*Rising districts (11 in the reports)*); the message when the group is made says so.
  - By size, Census 2011: the 10 largest states and the 25 largest districts.
  - Where Pitchmap has more data: states with Gvt school data, and states with grounds data.
  - From the selected group: copy it, split it into one group per state, or make a group of the districts that border it.
  - Undo takes any of these away.
- **Zoomed-out outlines.** When zoomed out, outlines are simplified. Simplifying can turn a very small shape inside out (Lakshadweep's islands at one zoom level), and on a globe an inside-out shape covers almost everything: it used to hide Andhra Pradesh, Karnataka and Kerala's group colours at the India view. Such a shape now uses the next finer level.
- **Less at once.** Things used less often sit one click away: rarely used map layers under **More**, and the sidebar folds into sections (Groups, Find, All states and districts, School networks, Projects, Sources), each with an icon and, for groups and networks, a count. Sections open by themselves when needed (School networks when you turn on Schools, Groups when clicks start adding to a group, and whichever one the guide is pointing at), and the ones you open stay open.
- **Messages** appear as a small card at the bottom of the screen, with a × to close, so they show wherever you are scrolled.
- **Name and mark:** Pitchmap. The mark is a football pitch drawn in outline: the touchlines, the halfway line and the centre circle.
- **Type:** Source Sans 3 throughout (Google Fonts), following Datawrapper's guide to fonts for charts and tables: a sans-serif of normal width, regular weight for text, bold only for titles and emphasis. Numbers use lining, tabular figures so they line up. No text is smaller than 12px.
- **Charts** follow Tufte's principles: bars start at zero, one axis per chart, the map coloured by rates rather than counts, the same colours for the same thing everywhere (ISL blue, I-League orange), and ordered colours for ordered groups (age bands run light to dark, youngest to oldest).
- **After Tufte's *Seeing with Fresh Eyes*:** lines are named at their ends in their own colour instead of a legend; grids are faint and drop out where every bar carries its value (the ranking shows only its zero line); children by age is a set of labelled bars, not a stacked strip; place names on the map grow with the town's population, so Mumbai or Kolkata read larger than a small district town. The NE clubs chart keeps a key, since its segments are too thin to label.
- **Craft fixes (Impeccable's guidance):** headings in sentence case, no small label above a heading, and no coloured bar down one side of a box: notes and highlighted rows use a full thin border or a soft fill instead.
- The PDF plan is set in Source Sans 3 too. `prep/build_pdf_fonts.py` cuts the Regular and Bold fonts down to the Windows-1252 characters the PDF uses (about 28 KB each) and, because the SIL Open Font License reserves the name "Source" for unmodified copies, renames the cut-down copy "Pitchmap Sans". It is stored in `vendor/pdf-fonts.js`; the licence is `vendor/source-sans.LICENSE`.

## Gvt School: government schools (north-eastern states)

The app labels this layer **Gvt School** everywhere (keys, panels, exports, info box); "Gvt schools" in running text.

- **Source:** UDISE+ (Ministry of Education), with each school's location as mapped by NCOG (BISAG-N). Compiled by DataMeet ([ramSeraph/indian_facilities](https://github.com/ramSeraph/indian_facilities), CC0 1.0) and served by bharatlas as `education/udise-schools/NCOG_UDISE_Schools.parquet`. `prep/build_schools.py` checks the file's sha256 and writes `data/schools.json` (columnar, coordinates delta-coded, about 3.2 MB; 0.8 MB gzipped). The register does not say which school year it reflects; the compiled file is from March 2026.
- **States:** Sikkim, Arunachal Pradesh, Nagaland, Manipur, Mizoram, Meghalaya, Assam and Tripura.
- **Tripura comes from a second source**, because it is not in the NCOG file: NIC School GIS (the government's school map at geoportal.nic.in, same UDISE+ codes and the same management and category codes), as scraped by DataMeet in June 2021 (github.com/datameet/udise_schools, commit de9b0aa, the eight `ud_dt_n_16xx` files; the repository has no licence file). `prep/build_schools.py` checks the files' sha256 and stops if Tripura ever appears in the NCOG file. Three things differ from the other states:
  - It is older: a June 2021 copy, against the March 2026 file for the rest. Tripura has 4,156 government schools in it.
  - It has **no enrolment or teacher figures**. Tripura's schools show "no enrolment figures"; a school network that includes them says how many it leaves out of its totals, and its CSV leaves those cells blank.
  - Its district LGD codes are wrong for some districts (Khowai and Gomati carry South Tripura's), so the district comes from the UDISE+ district code instead.
- **Government** means run by a government body: the state education department, tribal or social welfare departments, local bodies, other government, Kendriya Vidyalayas, Navodaya Vidyalayas, Sainik and railway schools, Central Tibetan Schools and other central government or PSU schools. Government-aided schools (run privately), private schools (including recognised madrasas) and unrecognised schools are not counted; the district panel gives their numbers.
- **Stage** is the highest class taught (UDISE school category), following India's school stages: **primary**, classes I–V; **upper primary** (middle), up to class VIII; **secondary** (high school), up to class X; **higher secondary** (senior secondary), up to class XII. Each school is counted once. Pre-primary (nursery, LKG, UKG) is not a UDISE school category; those classes run inside primary schools.

| State | Primary | Upper primary | Secondary | Higher secondary | All |
|---|---:|---:|---:|---:|---:|
| Arunachal Pradesh | 1,630 | 958 | 199 | 121 | 2,908 |
| Assam | 34,231 | 5,730 | 3,311 | 1,341 | 44,613 |
| Manipur | 1,918 | 509 | 370 | 96 | 2,893 |
| Meghalaya | 5,366 | 2,189 | 90 | 42 | 7,687 |
| Mizoram | 1,271 | 934 | 301 | 44 | 2,550 |
| Nagaland | 982 | 576 | 250 | 53 | 1,861 |
| Sikkim | 474 | 171 | 122 | 97 | 864 |
| Tripura (June 2021 source) | 2,103 | 1,083 | 574 | 396 | 4,156 |
| **Total** | **47,975** | **12,150** | **5,217** | **2,190** | **67,532** |

- **District counts** use the district UDISE+ records for each school. UDISE+ has not moved schools into the newest districts yet (Noklak, Shamator, Tseminyu, Chumoukedima, Niuland and Meluri in Nagaland; Bichom and Keyi Panyor in Arunachal Pradesh): their schools are counted in the district they came from, and the state panel says so.
- **On the map**, 4,875 schools are not drawn (54 of them in Tripura), because their mapped location lies more than 0.5 km outside their district (some by tens of kilometres). They are still counted. A school located inside a newer district carved from its own is drawn.
- **Using it:** turn on **Schools** under Show. The key on the map (titled **Gvt School**) has a tick box for each stage (ticked means shown) with its count for the open state or district, **only** beside each to show just that stage, and **show all** to tick them all again; the line above says how many schools are shown and which stages are filtered; undo and redo cover these choices, and **Reset** brings every stage and state back. The state panel has a table by district, with a tick box beside each district (ticked: its schools are on the map) and **only** to show just that district; the district panel has a tick box to show or hide its schools. Hover a school for its name, stage and UDISE code. Outside the open state, schools are drawn faintly.
- **Showing only some places:** "Showing schools in", at the top of the schools key, lists the states with a tick box each; ▾ opens a state's districts. Tick or untick any mix of states and districts, or click **only** beside one to show just that. The state panel has **Show only [state]'s schools** and the district panel **Show only this district**; **Show all** brings every state back. Undo covers these choices, and they are saved with the project.

## Grounds and stadiums (the eight north-eastern states)

Turn on **Grounds** under Show. Each public ground or stadium in Sikkim, Arunachal Pradesh, Nagaland, Manipur, Mizoram, Tripura, Meghalaya and Assam is drawn as a small pitch: **filled** if it is mapped as an area on OpenStreetMap, **hollow** if it is only a named place. Open a state to see its grounds up close. Hover or tap one for its kind, its district, roughly how big it is, and how many Gvt schools are within 1 km and 2 km (straight line), with the nearest one. The state and district panels have a **Grounds and stadiums** list; click a ground to zoom to it.

| State | Stadium | Football | Cricket | Several sports | Open ground | Futsal | **Total** | Mapped as areas | Named places only | On Wikipedia only | With a Wikipedia article |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Assam | 68 | 45 | 127 | 4 | 169 | 1 | **414** | 284 | 129 | 1 | 11 |
| Manipur | 10 | 60 | 2 | 0 | 163 | 1 | **236** | 62 | 174 | 0 | 2 |
| Meghalaya | 8 | 54 | 4 | 0 | 47 | 0 | **113** | 97 | 16 | 0 | 1 |
| Nagaland | 11 | 6 | 1 | 0 | 42 | 1 | **61** | 46 | 15 | 0 | 3 |
| Mizoram | 11 | 16 | 0 | 0 | 32 | 1 | **60** | 40 | 20 | 0 | 2 |
| Arunachal Pradesh | 6 | 3 | 1 | 0 | 40 | 0 | **50** | 39 | 11 | 0 | 0 |
| Tripura | 15 | 4 | 2 | 1 | 26 | 0 | **48** | 33 | 13 | 2 | 3 |
| Sikkim | 7 | 7 | 2 | 0 | 20 | 3 | **39** | 24 | 15 | 0 | 3 |
| **All eight** | **136** | **195** | **139** | **5** | **539** | **7** | **1,021** | **625** | **393** | **3** | **25** |

"Open ground" means no sport is recorded, or it is a recreation ground. 594 of the 1,021 have a name. The counts follow how well each state is mapped, not how many grounds it really has: Manipur's many named places, for example, come mostly from Overture's places data, and Arunachal Pradesh is thinly mapped.

- **OpenStreetMap** (via Overture Maps' land-use layer): areas tagged stadium, pitch or recreation ground. Courts (basketball, tennis and the like) and indoor stadiums are left out, and so are unnamed patches under 300 m². A pitch inside a stadium counts as the stadium.
- **Overture Maps places** (mostly from Meta): stadiums, sports fields and playgrounds, and places whose name says ground, stadium, maidan, football or futsal. Gyms, indoor halls, shops, camps and picnic spots are left out. A place within 150 m of an OpenStreetMap ground counts as that ground and gives it its name.
- **Size guide** (from the mapped area): 6,500 m² or more, room for a full-size pitch; 2,000, 7-a-side; 600, 5-a-side; less, small. A stadium's area includes its stands and track.
- **Wikipedia cross-check:** `prep/fetch_wiki_grounds.py` asks Wikipedia (one request at a time, waiting whenever Wikipedia asks it to, and keeping every answer so it never asks twice) for the articles in *Sports venues in [state]* and its sub-categories that have coordinates, plus a search for stadiums and grounds in the state. The API rate-limits shared cloud addresses, so the seven newer states were read with `--html`: the same category pages, search and articles, as ordinary Wikipedia pages, with each article's coordinates taken from its page (run on Sikkim, this gives exactly the API's three venues and coordinates). It finds 28 venues: 27 inside the states (Sikkim 3, Arunachal Pradesh 0, Nagaland 3, Manipur 2, Mizoram 2, Tripura 4, Meghalaya 1, Assam 12) and SSB Ranidanga Stadium, which is in West Bengal and left out. Each is matched, within 800 m and in the same state, to a ground with the same name, then to one sharing the distinctive words of its name, then to the nearest unmatched stadium or sports ground; a matched ground's card says Wikipedia has an article and links to it. 22 are matched. Two pairs of articles are one venue and are merged (a decision recorded in `WIKI_SAME` in `prep/build_grounds.py`): Jorhat District Sports Association Ground is Jorhat Stadium, and Polytechnic Institute Ground (Agartala) is Narsinghgarh International Cricket Stadium; the ground's card links to both articles, and search finds it by either name. Three venues that neither map has are added as **On Wikipedia only**: Swami Vivekananda Stadium and Narsinghgarh International Cricket Stadium (Agartala), and Jorhat Gymkhana Club (Jorhat). Arunachal Pradesh has no such category on Wikipedia, and its search finds no venue article. Mining Cricket Stadium is OpenStreetMap's "Mining Ground", at Rangpo; it sits on the line between Pakyong and Namchi districts and is placed in Pakyong by a correction in `DIST_FIX` in `prep/build_grounds.py`.
- **Limits:** neither source is an official list. Some grounds are missing, some may be private or used for other things, and the named places are unchecked. UDISE+ has no field for a school playground, so school grounds are only here if someone mapped them. Check on the ground before planning.
- **Choosing kinds:** with Grounds on, the grounds key on the map has two groups, **Kind** (stadium, football ground, cricket ground, ground for several sports, open ground, futsal arena) and **How it is mapped** (mapped as an area, named place only, on Wikipedia only), each row with a tick box and a count. Ticked means shown. **only** beside a row shows just that one (one click for "just stadiums"); **show all** ticks the whole group again. The two groups combine: a ground is shown when both its kind and how it is mapped are ticked, and the line at the top says the filter in words (for example "Filter: stadium, mapped as an area only."). If nothing matches, the key says so and offers **Show all grounds**. The map, the panel lists and the recommendations follow. **Reset** (beside Fold and Hide, shown only when something is hidden) brings back every kind, source and district. Undo and redo cover all of these choices, and they are saved with the project and in share links.
- **District by district:** the state panel's **Grounds and stadiums** starts with a table of the state's districts (grounds and stadiums in each) with a tick box (ticked: on the map) and **only** on every row, then lists the grounds under each district. In the grounds key, **Showing grounds in** has a tick box for every district (and the state), with **only** beside each and **Show every district** to undo. A district panel has **Show only this district's grounds**. Show one district, any mix, or all; the choice works with the kinds chosen, is undoable, and is saved with the project and in share links. The recommended grounds for a network use only the districts shown.
- **Grounds in a network:** find a ground by name in the School networks search box (grounds are listed first, with **Locate** to fly to one), or click a ground on the map and use **Add to [network]** on its card. A network can hold schools and grounds together: the distance table (straight line or by road), the lines on the map, own links, the CSVs and the Google Maps route all include its grounds, so the distance between two grounds, or between a ground and each school, is there. Networks with grounds are saved in projects and share links like any other.
- **Recommended ground for a network:** each network card has **Grounds for this network**. Every ground is measured from *all* the network's schools (its sub-groups' schools too), never just the last one added. The best one is shown on top, then the next nine, each with an **Add to** link. **Best means** chooses between the **shortest average trip** and the **shortest longest trip** (fairest for the school farthest away); **Measured** chooses by road or straight line. The top five are numbered on the map in marigold while the network is chosen. **Grounds (CSV)** gives every ranked ground with its distance from each school, both ways. Grounds that are within 60 km on average and among the 20 nearest by average or by longest straight trip are measured by road. A road trip includes the stretch from the school and from the ground to the nearest mapped road; half the grounds are within about 45 m of one, but a few in Assam and Manipur are more than 1 km away, so their road distances are rougher.
- Built by `prep/fetch_grounds.py` (Overture release 2026-11-18.0, read straight from its public S3 bucket for a box around each state) and `prep/build_grounds.py` (each ground placed in its district and clipped to its state's border) into `data/grounds.json`. Boxes (west east south north): Sikkim 88.0 88.95 27.05 28.15, Arunachal Pradesh 91.534 97.433 26.631 29.486, Nagaland 93.307 95.259 25.178 27.055, Manipur 92.949 94.765 23.813 25.712, Mizoram 92.237 93.457 21.92 24.541, Tripura 91.129 92.352 22.919 24.551, Meghalaya 89.8 92.823 25.009 26.138, Assam 89.681 96.038 24.116 27.991. To add a state, give the fetch script its name and box, and add it to `STATES` in the build script. After any change to `data/grounds.json`, run `python3 prep/build_roads.py`: the road file depends on the grounds.

## Undo

Every change can be undone: layers, filters, keys' choices, the open state or district, Map or Explore data, groups, networks and settings. Use the undo and redo arrows at the top, the same arrows on the map's controls, or Ctrl+Z / Ctrl+Shift+Z. A short note says what was undone. Moving or zooming the map is not a step; opening a project starts a fresh undo history.

**Reset everything** (the circular-arrow-with-a-cross button at the top after redo, and the same button on the map's controls under the undo and redo arrows) clears the map and starts fresh: groups, networks, layers, the stages, kinds and districts you hid, map colouring and the open place. It asks twice: a warning lists exactly what will be cleared, and **Reset everything** only works once you tick **Yes, I want to clear all of this**. Cancel, Esc or clicking outside leaves everything as it was. Saved projects are not touched, and right after a reset Undo brings everything back.

## School networks

- **Shaded area:** once a network has two or more schools or grounds, the area they cover is shaded on the map in the network's colour, with a wider margin and a stronger shade when zoomed out to a whole state (a light fill under a dashed outline with a white edge, so it shows on any background). **Area shaded** in the network's card turns it off or on, network by network.
- **Build one:** turn on **Schools**, then click schools on the map to add them to the chosen network (click again to take one out), or find a school by name or UDISE code. Several networks can be kept; each has a colour, a name and an **On map** tick box that shows or hides it on the map, with **only** beside it to show just that network; when some are hidden, **Show all** above the list brings them back. Networks are saved with the project and covered by Undo.
- **Children:** each school's boys and girls enrolled, from UDISE+ (the source's `tot_enr_cp` is boys and `tot_enr__1` girls: girls' schools have their children in the second, monastic schools in the first; `tot_enr__2` is their sum for every school). The network shows them by stage of school and gender, with girls per 100 boys and the number of teachers. UDISE+ gives enrolment for the whole school, not by class, so a higher secondary school counts all its children. The source does not say which school year.
- **Distances** can be measured in a **straight line** or **by road**; the switch is under School networks, next to km / miles, and is saved with the project. Map labels, the distance table, nearest and farthest, the total length of the lines and the CSV all follow it. **Distance table (CSV)** lists every pair of schools in the network with both measures. Hovering any school shows its nearest government school in a straight line and, once the road network is loaded, by road; the state and district school panels give the median for their schools.
- **Straight line** is over the ground (great-circle), as the crow flies, between the schools' map points.
- **By road** is the shortest drive on the roads mapped in OpenStreetMap, from the Overture Maps transportation data (release 2026-11-18.0, ODbL 1.0, © OpenStreetMap contributors). `prep/fetch_roads.py` reads only the parts of Overture's public files that cover the North-east (about 0.6 GB of 73 GB); `prep/build_roads.py` builds the network, attaches every school and every ground in `data/grounds.json` to it, and writes `roads.bin.gz` (about 6 MB), which the page loads the first time you choose By road. How it is built:
  - Roads a vehicle can use (motorway down to residential, service roads, tracks and roads of unknown class); not footpaths, steps or cycleways. One-way rules are ignored.
  - India only: the eight north-eastern states and the five north Bengal districts (Darjeeling, Kalimpong, Jalpaiguri, Alipurduar, Cooch Behar) that join Sikkim to Assam, so no route passes through Bangladesh, Bhutan, Nepal or Myanmar. Roads cut off from the main network in the map data are not driven on.
  - Each school is joined to the nearest point of the road network, or to a mapped footpath and along it to the network if that is shorter. Half the schools are within 45 m of a road; about one in ten is more than 1 km away, mostly in the hills where OpenStreetMap has no road mapped to the village. For those, that stretch is a straight line, so their road figures are rough, and the panels and tooltips say so.
  - In the page, the distance is worked out (Dijkstra's shortest path) when you pick the schools; the nearest school by road for every school is worked out in advance.
  - Its figures for some well-known routes, to compare with what you know: Guwahati to Shillong 106 km, Kohima to Imphal 137 km, Aizawl to Agartala 302 km, Gangtok to Mangan 54 km (20 km in a straight line), Gangtok to Namchi 71 km.
  - By road, the lines on the map are dashed: they show which schools are joined, not the road. **Road route in Google Maps** shows the actual route.
- **Join** sets the lines drawn between a network's schools: **Shortest lines** (the shortest set of lines that joins every school, a minimum spanning tree, in the chosen measure), **In list order** (a route from the first school to the last) **Closed loop** (the same route back to the first school, so three schools make a triangle), **My own links** or **No lines**. The ↑ button beside a school moves it up the list. The card gives the total length of whichever lines are drawn.
- **My own links:** click a school on the map to start, then the next and the next: each click links the last school to the one you click, including a school that is already linked. Click the first school of the chain again (or **Close the loop**) to close the loop; then click any school, even one in a loop, to start another chain or loop from it. **Finish** or Esc ends a chain without closing it. A single click never removes anything: **double-tap** a school (two clicks in quick succession) to take it out of the network with its links, or remove one link with its × in the list. The card's **Link** form joins any two schools directly. Loops need not touch: the card counts the **connected clusters**, the closed loops in each, their length, and the schools on their own, so one network can hold several separate loops to compare.
- **Sub-groups and groups:** **Put in** places a network on its own, inside one of your groups of states and districts, or inside another network as its sub-group, to any depth (Group › Network › Sub-group). **Add a sub-group** makes a new network inside this one. Cards show the path and are indented under their parent; deleting a network moves its sub-groups up a level. A group's card shows its tree: each state (whole, or the districts chosen, with the number of government schools), the districts, and the school networks in it with their sub-groups; **New school network in this group** starts one there.
- **School names on the map:** the first time you add a school, the map asks whether to show the names of the schools you pick. Show or Hide under School networks changes it later. Names are placed beside each school where they do not overlap another name.
- **Starting again:** **Clear schools** empties one network, **Remove all networks** removes every network, and **Reset** in the schools key turns every stage and every state back on. Undo reverses each.
- **Download as CSV** gives each school with its code, stage, district, children, teachers, location and its nearest school in the network in both measures. The card also shows a table of every pair (up to 20 schools); the distance table CSV has every pair for any size.

## Ask Pitchmap: questions and answers

**Ask Pitchmap** (the light-bulb button at the top, and its own section in the sidebar) answers questions from Pitchmap's own data and help. The answers are worked out in the browser: nothing anyone types is sent anywhere, and no AI service is used. A question is matched to the kinds of question Pitchmap knows. Anything else gets "Pitchmap can't answer that yet" and some questions it can answer. School and ground counts for India, or for a group reaching beyond the north-east, say that the data covers only the north-eastern states so far.

- **What it answers.**
  - For a state, district, group or all of India: population and the other census measures (children, literacy, female literacy, sex ratio, Scheduled Tribes, workers and more), with the figure for the state and India beside it and the place's rank.
  - Gvt schools by stage, grounds and stadiums by kind, football talent, neighbours, capital or headquarters, and the largest towns.
  - **Compare and rank:** "compare literacy in Kerala and Bihar", "which districts of Assam have the most children", "lowest female literacy districts in Bihar", "top 10 districts of India by population". A ranking has a **Make a group of these** button.
  - **Help:** how to make a group, share, undo, save a picture and so on.
  - **About the data:** sources, the 2026 figures, which states have school and ground data, and why there are 48 talent districts on today's map.
- **Which place.** A question that names no place is about what you are looking at: the selected district, the open state, the selected group, or India. The line under the question box says which. "My groups" means all your groups together.
- **The question library** (about 75 questions). The full window lists ready questions for the place you are looking at, under About {place} (population, children, girls per 1,000 boys, literacy, female literacy, literacy gap, sex ratio, child sex ratio, households, density, growth, towns, Scheduled Tribes, working women), Schools, grounds and football, Compare and rank, My groups, five Using Pitchmap topics (groups, the map, schools and grounds, saving and sharing, settings and help) and About the data (sources, boundaries, schools and grounds sources, which figures can be asked about, what sex ratio means, the 2026 figures, coverage, talent districts). Click one to get the answer. The question box also suggests library questions as you type, and remembers the last six questions asked (localStorage key `pitchmap.ask`).
- **In the sidebar** the section shows the question box, the answer and four suggestions, with **All questions…** for the full library. Like the other sections, it can be moved or hidden (see Customise the sidebar).
- **Places in answers are links:** click one to open it on the map.
- The questions and answers are in `src/ask.js`. To add a help answer, add an entry to `FAQ` and give it a topic in `FAQ_CAT` (or add it to `FAQ_DATA` for questions about the data). To teach it a new word for a measure, add it to `ASK_M`.

## Groups on and off

Each group has an **On map** tick box: untick it to hide the group's colour from the map and fold its figures away, tick it to bring it back. Clicking a group chooses it for adding places (or brings a hidden group back). When some groups are hidden, **Show all** above the list brings them back. Hidden groups stay in the project.

## Projects

**Projects** (top right) saves your work under a name: the groups, what the map shows and how it is coloured, the Explore view, where you are on the map, and your own notes and insights. Open a saved project to carry on, or start a new one with a clean map. Projects are kept in the browser (localStorage key `pitchmap.projects.v1`); **Download as a file** saves one as `pitchmap-<name>.json` (`format: pitchmap/project@1`) to keep it safe or pass it on, and **Open a file** brings it back. A dot after the project name means there are changes that are not saved. The **Projects** section in the sidebar shows the project open now with a **Save** button, and the other saved projects (groups, map and notes) with **Open**; **Name, notes and files…** opens the full Projects window.

## Population figures

| Level | Figure shown |
|---|---|
| India | Census 2011: 1,21,08,54,977. Projected 2026: 1,42,34,35,000 |
| State / UT | Census 2011 count, and the official projection for 1 March 2026 |
| District | Census 2011 count, if the district has kept its 2011 identity |

- **2026 is a projection, not a count.** It comes from the Technical Group on Population Projections (National Commission on Population, MoHFW, 2020), Table 8. There is no official district-level projection.
- **2026 district figures are estimates, not official.** With Projected 2026 chosen, a district shows its 2011 count times its state's official change from 2011 to 2026 (Table 8), rounded to the nearest hundred. This assumes every district grew at its state's rate. A district created after 2011 has no 2011 count and so no 2026 estimate.
- **2026 children by age are estimates, not official.** Each district's 2011 count for each single year of age and sex (C-13) is multiplied by its state's projected change from 2011 to 2026 for that sex and 5-year age group (Table 18, *Projected population by age and sex*). States are sums of their districts and India is the sum of the states: 40,57,28,944 under 18. Table 18 covers India, 22 states and one combined table for the seven north-eastern states other than Assam, which those seven use. Goa, Ladakh, Chandigarh, Puducherry, Lakshadweep, Andaman & Nicobar and Dadra & Nagar Haveli and Daman & Diu are not in it and use India's change. Table 18's Uttarakhand page is headed "Punjab" in the report; it is placed by its 2011 total (10,086 thousand).
  - The two former UTs Daman & Diu and Dadra & Nagar Haveli are added together to match today's merged UT.
- **State 2011 totals follow today's boundaries.** Each 2011 sub-district is placed in the state it lies in today. This matters for Andhra Pradesh and Telangana, and for Jammu & Kashmir and Ladakh, which were not separate in 2011. Those states carry a note saying so.
  - All 36 totals add up to exactly 1,21,08,54,977, the Census India total.
- **Districts on the map: 786.**
  - **638** match a 2011 district and show its count. 120 of these have since given up land to newer districts; the panel names those newer districts, because the 2011 count covers the old, larger area.
  - **148** were created after 2011, so there is no separate 2011 count for them. The panel names the 2011 district(s) they were carved from and gives those districts' 2011 populations.
    - For 5 of these (Old Delhi; Unakoti, Gomati, Khowai and Sepahijala in Tripura), the parent district could not be traced from the boundary data, so no parent is shown.
  - **2** (Muzaffarabad and Mirpur) were not enumerated in Census 2011 and are marked that way.
- **Group totals.** A group shows its total for the figures chosen. In Projected 2026, states add their official projection and districts their estimate, and the total says how many district estimates it includes. Districts with no separate 2011 count are listed in the group, but they add nothing to its 2011 total.
- **Puducherry:** Yanam and Mahe are not drawn in the boundary layer. Their people are still counted in Puducherry's total.
- **Children by age (Census 2011, C-13).** Figures are total (rural and urban); "age not stated" is left out. A district created after 2011 shows the figures for the 2011 district(s) its area came from, and says so. A district that has since lost area shows its 2011 extent. State figures add up today's state from whole 2011 districts; this is exact for every state except Andhra Pradesh and Telangana, where the seven Khammam mandals that moved to Andhra Pradesh in 2014 are counted in Telangana. All districts add up exactly to India: 44,41,53,330 children under 18 in 2011.

- **Towns.** The list is the Census 2011 towns of 10,000 people or more. Each is placed on the boundary of its urban local body, matched by its 2011 town code (Swachh Bharat Mission data, via bharatlas), or else on the GeoNames place of the same name that lies in that district. 4,454 of the 5,248 towns of that size are placed; the rest, mostly census towns with no matching name, are left off. The Swachh Bharat data has no towns for West Bengal, Manipur, Meghalaya, Mizoram or Tripura, so towns there come only from GeoNames.
- **Headquarters and capitals come from Wikipedia, not an official list** ("List of districts in India" and "List of state and union territory capitals in India"; revisions are recorded in `data/places.json`). Each is placed on the town of that name in its district, allowing for spelling (for example Rajouri and Rajauri) and for twin or merged towns (Kurukshetra is Census 2011's Thanesar, Dharwad is Hubli-Dharwad). Headquarters missing from both town lists take the coordinates of their Wikipedia article. 13 of the 786 districts drawn have no headquarters marked: six that Wikipedia's list does not have (three of Delhi's new districts, Meluri, Muzaffarabad and Mirpur) and seven whose headquarters have no coordinates on Wikipedia or none inside the state (Ballia, Hojai, Mohla-Manpur-Ambagarh Chouki, South West Khasi Hills, Keyi Panyor, Bichom, Lower Siang). Some headquarters lie just outside their district, as offices sometimes do (Alipore for South 24 Parganas, Amingaon for Kamrup). `data/places.json` lists every gap under `review`.
- **Explore uses Census 2011 indicators** (literacy, work, SC/ST, households, towns) for 2011 districts. A district created after 2011 has none; a district that has lost area shows them for its 2011 extent and has no people per km². People per km² uses the area of the boundaries drawn.

## Sources

Each file is checked against a fixed sha256. If a download fails or does not match, the prep stops; it never swaps in another source.

| Data | Source |
|---|---|
| District boundaries | bharatlas "Districts (2026)", release `bharatlas-lgd_districts-2026.12` (LGD / NIC Bharatmaps) |
| Sub-district boundaries (used only to trace 2011 codes) | bharatlas LGD sub-districts |
| 2011 population | Census of India 2011, State/District/Sub-district totals (`2011-IndiaStateDistSbDistTwn-0000.xlsx`), censusindia.gov.in |
| Children by age and sex | Census of India 2011, table C-13 *Single year age returns by residence and sex*, one file per 2011 state/UT, censusindia.gov.in |
| Census 2011 indicators (Explore) | the same 2011 workbook: Primary Census Abstract district totals and urban rows |
| Towns | Census 2011 town rows (same workbook); places from Swachh Bharat Mission (Urban) ULB boundaries via bharatlas, and GeoNames `cities500` (CC BY 4.0) as packaged in `geonamescache` 3.0.2 on PyPI |
| District headquarters, state capitals | Wikipedia (CC BY-SA 4.0), revisions recorded in `data/places.json` |
| Football talent (Explore plan) | two reports by **Richard Hood**, on whose work all of Pitchmap's football figures rest: *Our Talent Clusters: Indian football's hotbeds & how to develop them* (district top 35 for professional and RF Development League minutes, clusters, benchmarks) and *Mapping Our Minutes: Birthplace (place of early development) in Indian football* (state ranks by category). Both say they are not formal documents. Figures typed from the reports into `prep/build_football.py`, with page numbers. Two cluster pages in report A repeat figures from other pages (North West Punjab's % of pro minutes, South Goa's population); those cells are left out |
| Grounds and stadiums (the eight north-eastern states) | Overture Maps release 2026-11-18.0: land use from © OpenStreetMap contributors (ODbL), and places (CDLA Permissive 2.0) |
| 2026 projection | *Population Projections for India and States 2011–2036*, Table 8 (totals) and Table 18 (by age and sex) (nhm.gov.in copy) |

Exact URLs and checksums are in `prep/build_data.py` and in the `meta` block of `data/population.json`.

## Rebuilding

```bash
pip install geopandas pyarrow shapely openpyxl pdfplumber
```

```bash
npm install -g mapshaper
```

```bash
python3 prep/build_data.py
```

```bash
pip install xlrd
```

```bash
python3 prep/build_ages.py
```

```bash
python3 prep/build_indicators.py
```

```bash
python3 prep/build_places.py
```

```bash
python3 prep/build_football.py
```

```bash
python3 prep/fetch_grounds.py sikkim 88.0 88.95 27.05 28.15
```

```bash
python3 prep/build_grounds.py
```

```bash
python3 prep/bake.py
```

- `build_data.py` downloads the sources into `data/raw/`, checks them, and writes `data/india.topo.json` and `data/population.json`.
  - The district map is simplified to about 250 m, keeping shared borders.
- `build_ages.py` downloads the 36 C-13 files into `data/raw/c13/`, adds single years into the bands, checks that districts add up to their states and to India, reads Table 18 from the projections report (needs pdfplumber) for the 2026 estimates, and writes `data/ages.json`.
- `build_indicators.py` writes `data/indicators.json`: Census 2011 counts per 2011 district and per state today, checked to add up to India.
- `build_places.py` needs `data/raw/SBM_ULBs.parquet` (bharatlas), `data/raw/geonames/IN_cities500.json` (the India rows of `geonamescache`'s `cities500.json`) and the two Wikipedia pages in `data/raw/wiki/`. It writes `data/places.json` and prints what it could not match.
- `build_football.py` writes `data/football.json` from the figures in the two football reports, mapping each report place to the districts drawn (Mumbai is Mumbai and Mumbai Suburban, Delhi is all of Delhi's districts, Burdwan is Purba and Paschim Bardhaman), and checks there are 35 entries in each top-35 list.
- `bake.py` inlines the data and the libraries from `vendor/` (d3 v7 and topojson-client, ISC licence; jsPDF 4.2.1 and jsPDF-AutoTable 5.0.9, MIT licence; the cut-down Source Sans 3 for the PDF, SIL Open Font License) into `index.html`.
- The source for the page is `src/app.html`, with the Explore view in `src/explore.js`, the football plan in `src/football.js` and the report charts and panel in `src/reports.js`. The map is drawn on a canvas, at a level of detail that suits the zoom.
