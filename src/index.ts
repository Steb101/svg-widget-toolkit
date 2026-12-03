import { Window } from "./core/ui";
import { Button } from "./widgets/button";
import { Heading } from "./widgets/heading";
import { Checkbox } from "./widgets/checkbox";
import { RadioButton } from "./widgets/radiobutton";
import { ScrollBar } from "./widgets/scrollbar";
import { ProgressBar } from "./widgets/progressbar";
import { ToggleSwitch } from "./widgets/toggleswitch";

/* =====================================================================
   THEME (light coffee + dark coffee)
   ===================================================================== */

const lightTheme = {
    pageBg: "#EFE5D6",        // warm cream
    cardFill: "#FAF4E8",      // light cream
    cardStroke: "#D4C5A9",    // tan border
    headingColor: "#3E2723",  // dark espresso text
    subtleHeading: "#6F5B4E", // muted brown
};

const darkTheme = {
    pageBg: "#2B1F17",        // espresso
    cardFill: "#3D2E22",      // dark mocha
    cardStroke: "#5C4633",    // medium brown border
    headingColor: "#F4E4C1",  // cream text
    subtleHeading: "#C2A98C", // muted tan
};

/* =====================================================================
   PAGE STYLING
   ===================================================================== */

document.body.style.margin = "0";
document.body.style.padding = "0";
document.body.style.backgroundColor = lightTheme.pageBg;
document.body.style.fontFamily = "'Segoe UI', Arial, sans-serif";
document.body.style.transition = "background-color 0.25s ease";

const w = new Window(window.innerHeight - 10, '100%');

// Recolor the Window's background rect to match the page (it defaults to white).
// The Window class doesn't expose its inner rect, so we reach for it via the DOM.
const windowBgRect = document.querySelector("body > svg > rect") as SVGRectElement | null;
if (windowBgRect) {
    windowBgRect.setAttribute("fill", lightTheme.pageBg);
    windowBgRect.setAttribute("stroke", "none");
    windowBgRect.style.transition = "fill 0.25s ease";
}

/* =====================================================================
   COLLECTIONS - we keep references so we can theme them later
   ===================================================================== */

const cardRects: any[] = [];   // SVG.js Rect objects for cards
const allHeadings: Heading[] = [];

function drawCard(x: number, y: number, width: number, height: number) {
    const r = w.window.rect(width, height)
        .fill(lightTheme.cardFill)
        .stroke({ color: lightTheme.cardStroke, width: 1.5 })
        .radius(14)
        .move(x, y);
    cardRects.push(r);
    return r;
}

function makeHeading(text: string, x: number, y: number, fontSize: number, subtle: boolean = false): Heading {
    const h = new Heading(w);
    h.text = text;
    h.fontSize = fontSize;
    h.forecolor = subtle ? lightTheme.subtleHeading : lightTheme.headingColor;
    h.move(x, y);
    // tag subtle headings so we can color them differently in dark mode
    (h as any)._isSubtle = subtle;
    allHeadings.push(h);
    return h;
}

/* =====================================================================
   MAIN APP TITLE
   ===================================================================== */

makeHeading("Assignment 2 \u2014 Youssef's Toolkit", 40, 20, 26);

/* =====================================================================
   SECTION 1 - BUTTONS
   ===================================================================== */

const card1X = 40, card1Y = 90;
const card1W = 360, card1H = 200;
drawCard(card1X, card1Y, card1W, card1H);

makeHeading("Buttons", card1X + 16, card1Y + 14, 18);
const clickStatus = makeHeading("Status: 0 clicks", card1X + 16, card1Y + 50, 13, true);

const primaryBtn = new Button(w);
primaryBtn.label = "Click Me";
primaryBtn.size = { width: 140, height: 40 };
primaryBtn.fontSize = 15;
primaryBtn.move(card1X + 16, card1Y + 90);

const resetBtn = new Button(w);
resetBtn.label = "Reset";
resetBtn.size = { width: 100, height: 40 };
resetBtn.fontSize = 14;
resetBtn.move(card1X + 170, card1Y + 90);

let clickCount = 0;
primaryBtn.onClick(function (e) {
    clickCount++;
    clickStatus.text = "Status: " + clickCount + " click" + (clickCount === 1 ? "" : "s");
    console.log("[Button] onClick fired - label='" + primaryBtn.label + "', clickCount=" + clickCount);
});

resetBtn.onClick(function (e) {
    clickCount = 0;
    clickStatus.text = "Status: 0 clicks";
    console.log("[Button] onClick fired - label='" + resetBtn.label + "' (resetting counter)");
});

/* =====================================================================
   SECTION 2 - CHECKBOXES
   ===================================================================== */

const card2X = 420, card2Y = 90;
const card2W = 360, card2H = 200;
drawCard(card2X, card2Y, card2W, card2H);

makeHeading("Checkboxes", card2X + 16, card2Y + 14, 18);
const cbStatus = makeHeading("the goat: false | the best: false", card2X + 16, card2Y + 50, 12, true);

const cb1 = new Checkbox(w);
cb1.label = "the goat";
cb1.move(card2X + 16, card2Y + 85);

const cb2 = new Checkbox(w);
cb2.label = "the best";
cb2.checked = true;
cb2.move(card2X + 16, card2Y + 125);

let goat = false;
let best = true;

cb1.onChange(function (e) {
    goat = e.itemRef;
    cbStatus.text = "the goat: " + goat + " | the best: " + best;
    console.log("[Checkbox] onChange fired - label='" + cb1.label + "', checked=" + cb1.checked);
});

cb2.onChange(function (e) {
    best = e.itemRef;
    cbStatus.text = "the goat: " + goat + " | the best: " + best;
    console.log("[Checkbox] onChange fired - label='" + cb2.label + "', checked=" + cb2.checked);
});

/* =====================================================================
   SECTION 3 - RADIO BUTTONS
   ===================================================================== */

const card3X = 800, card3Y = 90;
const card3W = 320, card3H = 200;
drawCard(card3X, card3Y, card3W, card3H);

makeHeading("Radio Buttons", card3X + 16, card3Y + 14, 18);
const rbStatus = makeHeading("Selected: (none)", card3X + 16, card3Y + 50, 12, true);

const rb = new RadioButton(w, 3);
rb.labels = ["small goat", "medium goat", "large goat"];
rb.move(card3X + 16, card3Y + 80);

rb.onChange(function (e) {
    // payload now contains { index, label, checked }
    const payload = e.itemRef;
    rbStatus.text = "Selected: " + payload.label + " (n=" + payload.index + ", checked=" + payload.checked + ")";
    console.log("[RadioButton] onChange fired - n=" + payload.index +
                ", label='" + payload.label + "', checked=" + payload.checked);
});

/* =====================================================================
   SECTION 4 - SCROLL BAR
   ===================================================================== */

const card4X = 40, card4Y = 310;
const card4W = 280, card4H = 320;
drawCard(card4X, card4Y, card4W, card4H);

makeHeading("Scroll Bar", card4X + 16, card4Y + 14, 18);
makeHeading("Click track or arrows; drag thumb.", card4X + 16, card4Y + 46, 11, true);
const sbStatus = makeHeading("Position: 0 | Direction: none", card4X + 16, card4Y + 70, 12, true);

const scrollBar = new ScrollBar(w);
scrollBar.barHeight = 220;       // <-- custom property to set the height of the scroll bar
scrollBar.move(card4X + 130, card4Y + 90);

scrollBar.onScroll(function (e) {
    const data = e.itemRef;
    const pos = Math.round(data.position);
    sbStatus.text = "Position: " + pos + " | Direction: " + data.direction;
    console.log("[ScrollBar] onScroll fired - position=" + pos + ", direction='" + data.direction + "'");
});

/* =====================================================================
   SECTION 5 - PROGRESS BAR
   ===================================================================== */

const card5X = 340, card5Y = 310;
const card5W = 440, card5H = 320;
drawCard(card5X, card5Y, card5W, card5H);

makeHeading("Progress Bar", card5X + 16, card5Y + 14, 18);
const pbStatus = makeHeading("State: idle | Value: 0% | last delta: -", card5X + 16, card5Y + 50, 12, true);

const progressBar = new ProgressBar(w);
progressBar.progressWidth = 320;   // <-- custom property to set width
progressBar.increment = 15;        // <-- custom property to set increment
progressBar.move(card5X + 16, card5Y + 90);

const incBtn = new Button(w);
incBtn.label = "+" + progressBar.increment + "%";
incBtn.size = { width: 90, height: 36 };
incBtn.fontSize = 13;
incBtn.move(card5X + 16, card5Y + 140);

const customIncBtn = new Button(w);
customIncBtn.label = "+25%";
customIncBtn.size = { width: 90, height: 36 };
customIncBtn.fontSize = 13;
customIncBtn.move(card5X + 116, card5Y + 140);

const resetPBBtn = new Button(w);
resetPBBtn.label = "Reset";
resetPBBtn.size = { width: 90, height: 36 };
resetPBBtn.fontSize = 13;
resetPBBtn.move(card5X + 216, card5Y + 140);

incBtn.onClick(function (e) {
    progressBar.incrementBy();
});

customIncBtn.onClick(function (e) {
    progressBar.incrementBy(25);
});

resetPBBtn.onClick(function (e) {
    progressBar.reset();
});

// onIncrement updates the visible status with the delta so it's clear which
// button (15 vs 25 vs reset) caused the change.
progressBar.onIncrement(function (e) {
    const delta = e.itemRef.delta;
    pbStatus.text = "State: in-progress | Value: " + Math.round(progressBar.value) +
                    "% | last delta: " + (delta >= 0 ? "+" : "") + delta;
    incrementHeading.text = "increment value: " + (delta >= 0 ? "+" : "") + delta;
    console.log("[ProgressBar] onIncrement fired - value=" +
                Math.round(progressBar.value) + "%, delta=" + delta);
});

// onStateChange explicitly notifies on widget state transitions
progressBar.onStateChange(function (e) {
    const state = e.itemRef;
    pbStatus.text = "State: " + state + " | Value: " + Math.round(progressBar.value) +
                    "% | last delta: " + (state === "idle" ? "(reset)" : pbStatusLastDelta());
    if (state === "idle") {
        // After a reset, clear the increment heading too
        incrementHeading.text = "";
    }
    console.log("[ProgressBar] onStateChange fired - newState='" + state + "'");
});

function pbStatusLastDelta(): string {
    // pull last delta out of current pbStatus text if present
    const m = pbStatus.text.match(/last delta: ([+\-]?\d+)/);
    return m ? m[1] : "-";
}

// Increment value indicator — empty until the first click, then shows the most recent delta
const incrementHeading = makeHeading("", card5X + 16, card5Y + 195, 11, true);

/* =====================================================================
   SECTION 6 - TOGGLE SWITCH (Custom widget) -- DARK MODE TOGGLE
   ===================================================================== */

const card6X = 800, card6Y = 310;
const card6W = 320, card6H = 320;
drawCard(card6X, card6Y, card6W, card6H);

makeHeading("Toggle Switch (Custom)", card6X + 16, card6Y + 14, 18);
const tsStatus = makeHeading("Mode: light", card6X + 16, card6Y + 50, 12, true);

const darkModeToggle = new ToggleSwitch(w);
darkModeToggle.label = "Dark mode";
darkModeToggle.move(card6X + 16, card6Y + 100);

darkModeToggle.onChange(function (e) {
    const isOn = e.itemRef;
    // When dark mode is active, the toggle should offer to switch to "Light mode"
    // and vice versa. The label always describes the action that flipping it will perform.
    darkModeToggle.label = isOn ? "Light mode" : "Dark mode";
    tsStatus.text = "Mode: " + (isOn ? "dark" : "light");
    console.log("[ToggleSwitch] onChange fired - newLabel='" + darkModeToggle.label + "', on=" + isOn);
    applyTheme(isOn ? darkTheme : lightTheme);
});

/* =====================================================================
   THEME APPLICATION
   ===================================================================== */

function applyTheme(theme: typeof lightTheme) {
    // page background
    document.body.style.backgroundColor = theme.pageBg;
    if (windowBgRect) {
        windowBgRect.setAttribute("fill", theme.pageBg);
    }
    // recolor cards
    for (const card of cardRects) {
        card.fill(theme.cardFill).stroke({ color: theme.cardStroke, width: 1.5 });
    }
    // recolor headings
    for (const h of allHeadings) {
        const subtle = (h as any)._isSubtle === true;
        h.forecolor = subtle ? theme.subtleHeading : theme.headingColor;
    }
    // recolor widget label text + tracks for legibility against the new card fill
    const labelClr = theme.headingColor;
    cb1.labelColor = labelClr;
    cb2.labelColor = labelClr;
    rb.labelColor = labelClr;
    darkModeToggle.labelColor = labelClr;
    progressBar.labelColor = labelClr;

    // tracks: cream when light, dark mocha when dark
    const isDark = theme === darkTheme;
    progressBar.setTrackColors(
        isDark ? "#5C4633" : "#E8DBC4",
        isDark ? "#7A5E45" : "#C2A98C"
    );
    scrollBar.setTrackColors(
        isDark ? "#5C4633" : "#E8DBC4",
        isDark ? "#7A5E45" : "#C2A98C"
    );
}

/* =====================================================================
   STARTUP - apply light theme so the coffee palette is consistent from load
   ===================================================================== */

applyTheme(lightTheme);

console.log("===========================================================");
console.log(" Youssef's Toolkit Demo loaded.");
console.log(" Interact with the widgets above to see event messages.");
console.log("===========================================================");
