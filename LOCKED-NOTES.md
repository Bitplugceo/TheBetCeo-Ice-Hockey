# The owner's choices

This engine starts as new: everything in it may be checked, and a fault may be reported at every place.

**Only the points below are no faults. The owner chose or decided each of them, and only the owner can change one.** Do not report them and do not change them. The code round them is no exception: it may hold faults like any other. A test holds each of them (tests/locked-notes.test.mjs).

**#1 Three bookmakers alone: the line read last counts, the others confirm it**  
Before: Cloudbet's line stood first. Its closed lines had no price, and SportyBet's stored line could be 30 minutes old while another bookmaker had one of now.  
Now: Owner's orders of 30 December 2026: "Then Let's use those 3 alone" (Bangbet, SportyBet and Superbet; "delete the rest permanently") and "We should confirm all the lines together. Maybe sportybet own is 30 minutes old and the other two can use latest. That's what we will use". For each box (a market, or one period of it) the whole box comes from the bookmaker that was read last; read within the same three minutes Bangbet goes before SportyBet and SportyBet before Superbet. A line never gets the price of another line, moment or bookmaker. The others confirm it: how many show the same main line is counted. Nothing older than 90 minutes counts, a box nobody shows stays NaN. A game that is opened is asked for at that moment at Bangbet, and at Superbet where Bangbet shows little of it; SportyBet is never asked more often for it, its page comes by the timer as before. SportyBet is asked for one page every 30 minutes, not every 10, because it refused about every second read; since 29 December 2026 every page is read again after 30 minutes, one page every ten minutes. Booking has its own lane and does not wait for it. Since 30 December 2026, by the owner's order, reads are aimed at the games that start within the next hours when the list fills two pages or more (worker/aim.js): as many reads as before, and a page that was not asked for in an hour goes first at every second read.  
Where: `worker/book-lines.js`  
Behaviour test: `tests/three-books.test.mjs`

**#2 Two quick taps on the refresh button lock the app**  
Before: The word PREDICTIONS in the header was the lock button.  
Now: Owner's order of 30 December 2026: the refresh button stays at its place in the header of every page. One tap refreshes, two quick taps lock the app at once. So a refresh waits a third of a second for the second tap. The word PREDICTIONS is not shown any more; its button still stands in the page and does the locking. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#3 No winner market**  
Before: The owner said on 25 December 2026: no winner market in any of the five engines. Baseball still predicted the winner of the game; ice hockey only named it in its list of allowed markets; the other three had none.  
Now: No engine predicts, plays or books a market that is only on the winner. The handicap stays. Winner & Total is excluded from plays (owner's order of 31 December 2026): it is never predicted, played or booked. Winner picks of before that day keep their name and their result. Baseball still reads the bookmaker's chance on the winner, because its formula takes the expected margin from it.  
Where: `index.html`  
Behaviour test: `tests/verified-fixes.test.mjs`

**#4 The PIN has six digits, the sixth opens by itself**  
Before: Four dots stood on the PIN screen, and after four digits and a short pause the page sent four of the six: "Wrong PIN", and the owner was locked out.  
Now: Owner's order of 30 December 2026: six dots, and the sixth digit sends the PIN by itself, every time and on every phone. Fewer digits are never sent by themselves, however slowly somebody types. After two wrong ones in a row six to eight digits are sent when typing pauses, so that a longer PIN opens too. The button and Enter still work. The phone keeps nothing about the PIN, not its length either.  
Where: `tools/engine-lock.client.js`  
Behaviour test: `tests/pin-own-page.test.mjs`

**#5 Home-screen name is TheBetCeo 🏒**  
Before: Add to Home Screen showed a different name (engine title/short name), so the owner had to rename it by hand on her phone.  
Now: Owner order 26 Dec 2026: manifest name and short_name, apple-mobile-web-app-title and page title are all exactly "TheBetCeo 🏒", with the shared TheBetCeo engine icon, so Add to Home Screen shows that name and icon by itself. Existing home-screen icons keep their old name until removed and re-added.  
Where: `index.html`

**#6 The app refreshes itself on open**  
Before: Opening the home-screen app could show the saved old copy until the owner refreshed by hand.  
Now: On open, and on coming back after a minute away, the app asks for the newest copy and reloads once only if a new version arrived, never while typing. The unlock and settings stay. Changed in all six engines and the VCF page.  
Where: `index.html`  
Behaviour test: `tests/refresh-on-open.test.mjs`

**#7 The PIN screen fills the whole phone and never zooms**  
Before: A small card, later a page with a white strip under it on an iPhone.  
Now: Owner's order of 30 December 2026: the PIN screen reaches from the top of the glass to its bottom edge, also when an iPhone gives the app a page that is a status bar too short. A tap never zooms. The page of the app is always a little longer than the glass, because an iPhone cuts only a shorter one: so the tabs stand on the bottom edge too.  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#8 A match in Auto Parlay whose line moved since**  
Before: A match that Auto Parlay predicted itself is not refreshed when the line moves, until you tap Predict.  
Now: It says "The line moved, tap Predict". Nothing is predicted again by itself: that is the owner's rule. Basketball looks at the lines when it books. Football has no Auto Parlay run.  
Where: `index.html`  
Behaviour test: `tests/list-fixes.test.mjs`

**#9 The PIN is taken on the Cloudflare address of the engine**  
Before: The check of note 804 knew only the GitHub address and the Worker's own copy. The owner opens the engines from their Cloudflare Pages address, so the right PIN was refused on the owner's own phone as soon as the last 12-hour unlock ended, in all six engines.  
Now: The Cloudflare Pages address of each engine (and its previews) and the GitHub address are the engine's own page. Another website is still refused, also one whose name only looks like ours. The message names the address of the page, so a screenshot tells what is wrong.  
Where: `new-worker.js`  
Behaviour test: `tests/list-fixes.test.mjs`

**#10 A total that can not be right is no pick**  
Before: A total that can not be right still got a pick with grade A; only handicaps had a guard.  
Now: A total further from our number than any real result can go is taken for a data error: no play, and the reason says so. The owner's choice of 27 December 2026. Basketball, American football and baseball had such a guard already (a range for each line). Football has no line of goals to play.  
Where: `index.html`  
Behaviour test: `tests/model.test.mjs`

**#11 Small buttons, a bigger area for the finger**  
Before: Some buttons in Auto Parlay were small for a finger.  
Now: The look is the same. A bigger area around each button reacts, as far as the next button allows. The lock icon stays as ordered. The owner's choice of 27 December 2026, the same in all six engines.  
Where: `index.html`  
Behaviour test: `tests/touch-area-page.test.mjs`

**#12 A tap on the league that is already chosen loads its games once more**  
Before: A tap on the chosen league did nothing, so a list that had not loaded could not be asked for again. In basketball a load could also be dropped without a word when the page was wiped right after the tap.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". Every tap on a league loads its games. In basketball the load is kept as long as that league is still chosen.  
Where: `index.html`  
Behaviour test: `tests/games-used-page.test.mjs`

**#13 Saved numbers are not used once one of the teams has played since**  
Before: Numbers that were saved by the automatic run were used for hours, also when one of the teams had played a game in the meantime.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The coming games of both teams are kept with the numbers. Once such a game is over, everything is fetched again, on the phone and in the background run. Football has no saved numbers: all of its predictions are made anew every hour.  
Where: `index.html`  
Behaviour test: `tests/games-used-page.test.mjs`

**#14 A box never calls the games of an earlier season verified**  
Before: The box said 5/5 VERIFIED while some of the five games were from an earlier season.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main", on the last-5 window of 31 December 2026 (note #50). The box says "3/5 THIS SEASON + 2 OLDER", and the list of used games marks the older ones. In basketball the home and away boxes hold games of this season only. Which games count did not change: ice hockey, American football and baseball use the last five over the end of a season on purpose. Tennis has no seasons, and football's winter breaks are too long to tell a season by them.  
Where: `index.html`  
Behaviour test: `tests/games-used-page.test.mjs`

**#15 Rest days count the games of every competition**  
Before: A cup or European game the day before was not seen, so a team counted as rested.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The last game in any competition sets the rest days. It never enters the last five. In ice hockey the rest days are only kept for study. The formulas of baseball, tennis and football use no rest days, and American football's teams play in one competition only.  
Where: `index.html`  
Behaviour test: `tests/games-used-page.test.mjs`

**#16 A missing value shows NaN everywhere, not a dash**  
Before: Places without a value showed a dash: cells, grades, lines, chances and the other missing numbers and names on the page.  
Now: Owner's order of 28 December 2026: "NaN" everywhere a value is missing. In shared/table-view.js and in index.html every display dash is now "NaN"; an older record that holds a dash is shown as "NaN" and is still read as missing, and "NaN" is read as missing too, so no check mistakes it for a team, a grade or a pick. Dashes that separate words, mark a range or stand inside a stored key are not values and stay. The same in all six engines.  
Where: `index.html`  
Behaviour test: `tests/table-view.test.mjs`

**#17 Design choice of the owner: no list "Games used" on the page**  
Before: The list of the games behind the numbers stood under the boxes.  
Now: It is not shown in any engine. The engine still knows the games: the rest days, the count beside a box and the test "has a team played since" work as before.  
Where: `shared/games-used.js`  
Behaviour test: `tests/order2.test.mjs`

**#18 Design choice of the owner: no line about the siren under "Tracked Picks"**  
Before: A small line said what one, two and three taps on the siren do.  
Now: The line is gone. The siren works as before: one tap the raid, two taps the logs, three taps the report.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#19 Design choice of the owner: a line that is closed for a moment still fills the box**  
Before: This was reported as a fault (basketball round 2 issue 180).  
Now: Kept on purpose. A line that a bookmaker has closed for a moment is still the line of that game, and predicting on it is better than filling nothing. It stays for at most 90 minutes and without a price, and only when no bookmaker has the box open. Do not report or change it.  
Where: `worker/books.js`  
Behaviour test: `tests/three-books.test.mjs`

**#20 No prediction stays old: made again after three hours and twenty minutes, or when the line moves half a point**  
Before: The page used a saved prediction up to twelve hours old.  
Now: Owner's order of 29 December 2026: the page uses none older than six hours, as American football, tennis and baseball do. The background run makes each prediction again after 200 minutes, or when a line moves half a point.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#21 The recent form counts games of this season and the last one, nothing older**  
Before: The last five games, and the last five at home or away, were filled up from any older season.  
Now: Owner's order of 29 December 2026: "Anything older than last season should be counted out but if it's still within the range of this current season and last then it's acceptable". One shared rule in all engines: a game of the last twelve months always counts, one older than two years never, and between them the breaks between seasons are counted (tennis: calendar years). The meetings of the two teams have their own rule, and the team ratings weigh old games down by themselves.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#22 The price is kept with every line the recorder sees**  
Before: The recorder kept prices only for the first and the last look at a game. A pick made in between had no price: 189 of 1,841 played picks in basketball had one.  
Now: Owner's order of 29 December 2026: "if price is available then record it". Every move of the main line keeps both prices, and a price that changes by 0.05 or more is written down too. The price of a pick is the one that stood at its line when it was made, SportyBet's first, else Bangbet's, else Superbet's; else the first or last look as before. Without any price the pick stays as it is.  
Where: `tools/money-core.mjs`  
Behaviour test: `tests/order2.test.mjs`

**#23 The price is known to the engine only and is never shown, and a pick without a price is no pick (owner, 29 and 31 Dec 2026)**  
Before: First, by the owner's order of 29 December 2026, a pick without a price was made as always. That is over.  
Now: Owner's order of 29 December 2026: "let it be known to the engine alone it should never show". No page shows a price beside a pick. Owner's order of 31 December 2026: "every line must have a price; any pick without price is NO PLAY". A suspended line, a line typed by hand or one that no bookmaker prices now is NO PLAY with the reason in words; the engine's own opinion is kept with it and goes on being judged. No price is invented or taken from another line.  
Where: `shared/price-rule.js`  
Behaviour test: `tests/order2.test.mjs`

**#24 A pick that its own price can not pay is no pick**  
Before: Nothing asked whether the price pays for the win chance: a pick of 62% was played at 1.45 too, where it loses money by its own number.  
Now: Owner's order of 29 December 2026: "if price is available use it, if not then let it work like that". After all other rules, a pick with a known price stays only when the win chance it is played on, times that price, is more than 1; else it is NO PLAY with the reason in words, without the number. No price: no pick (owner, 31 December 2026). The stricter form, with the learned honest chance or a margin on top, is NOT used: it is measured every day by the money job (chance times price, kept against dropped, 300 games needed) and tells when it is proven. The learner goes on judging the line alone.  
Where: `shared/price-rule.js`  
Behaviour test: `tests/order2.test.mjs`

**#25 Wide line ranges: no block any more**  
Before: A line typed as a range, such as 4.5-8.5, was thrown away without a word. There was never a wide-range block here.  
Now: Owner's order of 29 December 2026: a range, however wide, is no reason for NO PLAY. The middle of it is the line, and the projection and the needed edge decide. The bookmakers' own lines come in as one number, so this is about typed lines only.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#26 Design choice of the owner: the learners judge the line at 55%**  
Before: Reviews wanted the learners to judge by the money that came back.  
Now: The owner's rule stays: the learners judge the line alone, 55% at the least. A price only serves the pick of the moment, when there is one, and is recorded.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#27 Decided by the owner: a slip starts with eight legs and shows no price**  
Before: Reviews wanted fewer legs at the start, and the joint chance, price and return on the slip.  
Now: The owner decided it on 29 December 2026: eight legs stay the start (yes to keep eight), and no joint chance, price or return is shown (no). The owner can still choose any number of legs.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#28 Owner's order of 29 December 2026: a server without a PIN locks itself**  
Before: When the PIN was taken off the server, every question about data was answered to anybody.  
Now: Without a PIN nothing is answered but the lock's own two questions. No PIN and no made-up unlock opens it. All six engines the same. The tests of other parts run a server without a PIN; they set a mark inside their own process, which no setting, address or request can do, and which never opens a server that has a PIN.  
Where: `new-worker.js`  
Behaviour test: `tests/no-pin-shut.test.mjs`

**#29 One unlock counts for its 12 hours and the lock is never seen meanwhile**  
Before: Since 29 December 2026 the app was covered at each start until the server had confirmed the unlock. The PIN screen or its cover flashed each time the sport was changed or the app was opened again.  
Now: Owner's order of 30 December 2026: while this phone holds an unlock that has not ended, the app opens at once and no lock and no cover is seen, at a new start and when the sport is changed. The server is asked meanwhile: when it says that the unlock does not count, the PIN screen comes. A server that can not be reached closes nothing and is asked again by itself. An unlock from another tab opens a standing PIN screen only after the server has said yes. A server without a PIN opens nothing. This replaces the owner's order of 29 December 2026. All six engines the same.  
Where: `tools/engine-lock.client.js`  
Behaviour test: `tests/lock-check-page.test.mjs`

**#30 Design 1: five tabs at the bottom of Home, a slide goes back**  
Before: The tabs stood on every page and jumped or were cut on the phone. Their order was Home, Parlay, Picks, Results, More.  
Now: Owner's order of 30 December 2026: Home, Picks, Results, Parlay and More, in this order, stand at the bottom of Home and of no other page. On every other page a slide goes one step back, to the right as well as to the left (owner's order of 30 December 2026: both sides), also from a page opened inside another. The refresh button stands in the header, nothing floats over the page. The cross of a page is not seen, a keyboard and a screen reader still find it. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#31 Home is the engine's own first page**  
Before: The first page showed the games of the day as cards.  
Now: Owner's order of 30 December 2026: the old Home is back: League Tier, the lines, both teams, H2H, and the buttons under them. The tabs at the bottom stay. The header, as on all pages, is a straight red band without round corners, up to the top of the glass (owner's words of 30 December 2026: "Header still round"), with the warning sign exactly in the middle, then the ball of the sport with its arrow immediately before the debug button, and the refresh button last. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#32 Tracked Picks is the engine's own table**  
Before: Each match was a card.  
Now: Owner's order of 30 December 2026: the old table is back. The header is the new one, with the round Military Raid button beside the refresh button. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#33 Design 4: Results as cards**  
Before: A table with the number of the row before each match.  
Now: The same rows as cards, with the league's flag and how much was won today. The counting is the engine's own, nothing was changed in it. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#34 Auto Parlay is the engine's own page**  
Before: Its buttons stood in another order and the picks were cards.  
Now: Owner's order of 30 December 2026: the old Auto Parlay is back, with all its buttons at their old places, under the new header. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#35 The debug button and Military Raid stand in the headers, More holds the rest**  
Before: More held Military Raid, the debug page and copy too.  
Now: Owner's order of 30 December 2026: the debug page opens with its microscope in the header of Home, right after the ball of the sport, Military Raid with its light in the header of Tracked Picks; the message of Military Raid stands exactly in the middle of the page. More holds the engine report, the learning page, backup, the notifications and the dark look. It has no Lock now and no list of the engines: two quick taps on the refresh button lock, and the ball changes the sport. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#36 Design 7: the dark look has a switch**  
Before: Only the phone decided whether the page was dark.  
Now: A switch under More. Without a choice the phone decides, as before. The choice is kept on the phone. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#37 Design 8: the keys of the PIN are as big as those of the phone**  
Before: A small box and the keyboard of the phone, later keys that were too small.  
Now: Owner's order of 30 December 2026: nine round keys as big as on the iPhone's own screen, a dot for each of the six digits, and the words of the lock above them. The key with the tick is the Unlock button, and the PIN is written nowhere. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#38 Design 9: the ball in the header leads to all six sports**  
Before: Each engine had only its own address.  
Now: A tap on the ball shows the six balls, a tap on one changes the whole page to that sport. On basketball's address the five others stand in folders of it, so the app stays open; the app starts with basketball. Opened at its own address, an engine leads to the others at theirs. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#39 One PIN opens all six on the shared address**  
Before: Each sport would have asked for the PIN again.  
Now: After an unlock on basketball's address the five others are unlocked too, each by its own server. A server that says no is asked once, and that sport asks for its PIN itself. Two quick taps on the refresh button lock all six. The PIN is not kept, only the unlock that each server gave. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#40 The button of Auto Parlay is called Predict**  
Before: For one day it was called Build my slip.  
Now: Owner's order of 30 December 2026: with the old page its old name is back, on the button and in every message that names it. Football has no such button.  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#41 A tap on a league shows its matches at once**  
Before: The matches often stood there only after a second or third tap. The league of the last visit came back after a reload.  
Now: Owner's order of 30 December 2026: a tap on a league opens the list of its matches by itself, and the list fills by itself while the matches are still being read. After a reload or a refresh no league is chosen and the day is Today. The same text in all six engines (shared/match-list.js).  
Where: `index.html`  
Behaviour test: `tests/first-tap-page.test.mjs`

**#42 A chosen match that is predicted already shows its table at once**  
Before: The table came only after Run. A box told that saved stats were used and offered to read them again.  
Now: Owner's order of 30 December 2026: choosing a match that is predicted already fills its boxes and shows its output table by itself, as if Run was pressed. It is only shown: no pick is saved and the learner sees nothing before Run. Run reads only the lines of now, at most once a minute, and predicts again. There is no card of the ready prediction, no text about saved stats and no button Refresh stats. All six engines the same.  
Where: `index.html`  
Behaviour test: `tests/instant-page.test.mjs`

**#43 A count is shown only when it is right**  
Before: The numbers of the picks showed what the phone remembered and changed a moment later.  
Now: Owner's order of 30 December 2026: the counts on Tracked Picks and Results wait until they are certain; a number that will change is never shown first. The same text in all six engines (shared/table-view.js).  
Where: `index.html`  
Behaviour test: `tests/first-count-page.test.mjs`

**#44 A new line replaces the pick: one row for a game and market**  
Before: The same game and market could stand in Tracked Picks two, three and four times, each with another opening line: a phone that had not read the saved picks yet took the newest prediction in as a second pick.  
Now: Owner's order of 30 December 2026: the same market of the same game is one pick. A new line takes the place of the old one in the same row, and "Opening line" stays beside it. Two open picks of one game and market become one again on every phone: the one made first stays. When the new line gives NO PLAY the pick leaves the table at once, and it comes back when it plays again before the game starts.  
Where: `shared/line-watch.js`  
Behaviour test: `tests/one-row.test.mjs`

**#45 Every predicted game is looked at again every ten minutes**  
Before: Lines of games that were predicted already were looked at once an hour.  
Now: Owner's order of 30 December 2026: "Every already predicted games should fetch new lines for all the matches already predicted every 30mins. Or even 5 or 10mins". The background job looks every ten minutes and predicts the games whose line moved. The phone takes the new pick over by itself.  
Where: `.github/workflows/shadow-run.yml`  
Behaviour test: `tests/every-ten.test.mjs`

**#46 Two more bookmakers are read for prices (owner, 30 Dec 2026)**  
Before: A price could only come from SportyBet or Cloudbet. A closed line, or a game whose copy of SportyBet was old, had no price anywhere else.  
Now: Owner's order of 30 December 2026, after the same was approved for basketball: "Yes. And that's how we will do it for the rest of the engines too". Bangbet, then Superbet, are read by the timer after all its other work: soonest games first, a few in each run, with a daily cap and long pauses after a refusal. The prices are kept with the bookmaker's name and their age and are never handed out after 90 minutes. Since the same day their lines are the lines of the engine (#1). When a prediction is saved without a price of its own, the kept price at exactly the same market, line and side is noted beside it (shadowPrice), or the reason why there is none.  
Where: `worker/books.js`  
Behaviour test: `tests/books.test.mjs`

**#47 The slip of Auto Parlay is mixed over leagues and markets, and holds only what is worth its price (owner, 30 and 31 Dec 2026)**  
Before: The slip took the games with the highest chance, whatever league or market they came from. EV was a setting with five choices that began at Off.  
Now: Owner's order of 30 December 2026: "I wand it to show the Ev settings too" and "If the engine has looked at everything together, it should now give me games that best match and can be in the same 8 game booking game ... So it might take one game from Germany and put another from Spain". The slip takes the strongest picks of all chosen leagues together; each time a league or a market stands on it already, another pick of it counts one point of chance less, and of one game the market that fits the others is taken. Owner's order of 31 December 2026: "For the Ev just make one settings permanent" and "Auto Parlay up to 8 legs only as many as pass EV gate never fill count". The choice is gone; one rule is always on: a pick goes on the slip only when a price is known and its EV (chance times price, less 1) is above 0, best value first. Owner's later order of the same day: "Dont let it cap at 8, let it be unlimited": the slip holds every pick that is worth its price, unless she sets a number herself; it is never filled up with others. One code of SportyBet holds at most 50 games; Split makes several codes. The higher levels of 3, 5 and 10 percent are only measured, not used. No price is guessed and none is shown. Kickoff keeps the order of the starts. The same text in all six engines (shared/slip-mix.js).  
Where: `index.html`  
Behaviour test: `tests/slip-mix.test.mjs`

**#48 Every pick keeps a price receipt (owner, 30 and 31 Dec 2026)**  
Before: Only the price of the picked side was kept, without the bookmaker, the other side's price, the time or the reason when there was none.  
Now: Owner's order of 31 December 2026, as basketball has it since 30 December: every pick keeps a receipt of what it was made against: the bookmaker, the market, the line, the side, both prices, whether it was the main line and when the price was read, or PRICE_MISSING with the reason. It is written once and never changed. It is for the engine only: no page shows a price; the tracker says how many picks have one. It asks no bookmaker anything more.  
Where: `shared/price-receipt.js`  
Behaviour test: `tests/price-receipt.test.mjs`

**#49 What the learners really did stands on top of the Learning page (owner, 31 Dec 2026)**  
Before: The page counted the live changes in one of its boxes; what the last change was had to be looked up in the logs further down.  
Now: Owner's order of 31 December 2026 ("fix / implement everything 100%", Part 13 of the owner's document): the first lines of the Learning page say whether anything learned plays now (TESTING, LIVE or OFF), how many learned changes are applied, and the last one with its day and its number of games. The count is the same as in the box below. Nothing is rounded up: 0 stays 0, a day or a number that was not recorded is said to be so, a count that could not be read is NaN. It shows only; no learner changes anything it did not change before. The same text in all six engines (shared/learner-honest.js).  
Where: `index.html`  
Behaviour test: `tests/learner-honest.test.mjs`

**#50 All six engines stripped to last 5 only (owner, 31 Dec 2026)**  
Before: Form, meetings and inputs used a wider window in places.  
Now: Every engine uses last 5 only: form, meetings, inputs, gates and presentation. Zero trace of the old window anywhere. Locked rules stay.  
Where: `shared/one-rule.js`  
Behaviour test: `tests/shared-same.test.mjs`

**#51 Staking is deleted for good (owner, 31 Dec 2026)**  
Before: The measuring tool of the value levels held empty places for a bankroll, a unit and loss limits, and a few texts spoke of staking.  
Now: Owner's ruling of 31 December 2026: "Staking: delete it permanently. I will not give staking amounts. Remove it entirely, not just switched off." No engine has a place for an amount, works one out or advises one. The least price a pick may have stays: it is a rule about the price, not about money. The word "stake limit" stays only where SportyBet itself refuses a slip for that reason.  
Where: `tests/no-staking.test.mjs`  
Behaviour test: `tests/no-staking.test.mjs`

**#52 Every slip gets a Bangbet code as a backup (owner, 31 Dec 2026)**  
Before: Auto Parlay booked at SportyBet only; when SportyBet paused or refused there was no code at all.  
Now: Owner's order of 31 December 2026: "there should be a backup. It should book on bang bet too and I will convert with the app I showed you". One tap makes both codes: the SportyBet code as before, and beside it a Bangbet code out of the same games, also for Split and Random codes. The page asks Bangbet itself, so the code comes also when SportyBet pauses, refuses or does not answer. It carries Bangbet's own lines and prices of now; a game or a line Bangbet does not have is left out and named, never made up. No account and no money.  
Where: `shared/slip-bangbet.js`  
Behaviour test: `tests/slip-bangbet.test.mjs`
