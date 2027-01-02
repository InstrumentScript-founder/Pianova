const audioContext = new AudioContext();
let stopRequested = false;
let metronomeTimer = null;
let activePianoNotes = [];

let piano;
let pianoReady = false;
Soundfont.instrument(audioContext, "acoustic_grand_piano").then(function(instrument) {
    piano = instrument;
    piano.connect(audioContext.destination);
console.log("Audio destination:", audioContext.destination);
console.log("Instrument connect:", typeof piano.connect);
    pianoReady = true;
    console.log("Piano loaded!");
    console.log("Piano ready:", pianoReady);
console.log("Instrument:", piano);
console.log("Play function:", typeof piano.play);
}).catch(function(error) {
    console.error("Piano failed to load:", error);
});

function playMetronomeClick(accent = false) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.frequency.value = accent ? 1200 : 800;
    gain.gain.value = 0.15;

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.05);
}
const noteMap = {
    "1": "C",
    "2": "D",
    "3": "E",
    "4": "F",
    "5": "G",
    "6": "A",
    "7": "B",
    "1.5": "C#",
    "2.5": "D#",
    "4.5": "F#",
    "5.5": "G#",
    "6.5": "A#"
};
document.getElementById("play-button").addEventListener("click", async function() {
    stopRequested = false;
    const code = document.getElementById("piano-code").value.trim();
    const bpm = Number(document.getElementById("piano-tempo").value);

if (!Number.isFinite(bpm) || bpm < 20 || bpm > 240) {
    document.getElementById("error-message").textContent =
        "Tempo must be between 20 and 240 BPM.";
    return;
}

const beatDuration = 60000 / bpm;
const metronomeEnabled =
    document.getElementById("metronome-toggle").checked;

    const beatsPerMeasure = Number(
    document.getElementById("time-signature").value
);

let metronomeBeat = 0;

function startMetronome() {
    if (!metronomeEnabled) return;

    metronomeBeat = 0;

    tickMetronome();
    metronomeTimer = setInterval(tickMetronome, beatDuration);
}

function tickMetronome() {
    playMetronomeClick(metronomeBeat === 0);
    metronomeBeat = (metronomeBeat + 1) % beatsPerMeasure;
}

function stopMetronome() {
    clearInterval(metronomeTimer);
    metronomeTimer = null;
}

document.getElementById("stop-button").addEventListener("click", function() {
    stopRequested = true;
    stopMetronome();

    activePianoNotes.forEach(note => {
        try {
            note.stop(audioContext.currentTime);
        } catch (error) {
            console.log("Note already stopped.");
        }
    });

    activePianoNotes = [];
});

    document.getElementById("error-message").textContent = "";

    if (!piano) {
    document.getElementById("error-message").textContent =
        "Piano is not loaded!";
    return;
}

    await audioContext.resume();
    startMetronome();
    console.log("Audio state:", audioContext.state);
console.log("Piano ready:", pianoReady);
    console.log("Destination:", audioContext.destination);
console.log("Audio state:", audioContext.state);
console.log("Piano:", piano);

    console.log("PLAY BUTTON WORKING");
console.log("AUDIO:", audioContext.state);
console.log("PIANO:", pianoReady);
    console.log("Audio state:", audioContext.state);

    const notes = code.match(/\(|\)|[^()\s]+/g) || [];

    let insideGroup = false;
let groupSections = [];
let currentSection = [];

async function playNote(item, duration) {
    const cleanItem = item.replace(/_+$/, "");

const noteNumber = cleanItem.split("'")[0];
    const octave = cleanItem.split("'")[1];
    if (!/^[0-8]$/.test(octave)) {
        document.getElementById("error-message").textContent =
            "Octave out of range: " + item;
        return false;
    }

    if (noteNumber === "3.5" || noteNumber === "7.5") {
        document.getElementById("error-message").textContent =
            "No black key exists here: " + item;
        return false;
    }

    const playingNote = piano.play(
    noteMap[noteNumber] + octave,
    audioContext.currentTime,
    { duration: duration / 1000 }
);

activePianoNotes.push(playingNote);

    return true;
}
for (let i = 0; i < notes.length; i++) {
    if (stopRequested) break;

    const item = notes[i];

    if (item === "(") {
        insideGroup = true;
        groupSections = [];
        currentSection = [];
        continue;
    }

    if (item === ")") {
        if (currentSection.length > 0) {
            groupSections.push(currentSection);
        }

        // Check whether the next tokens repeat this same chord.
        let extraBeats = 0;
        let nextIndex = i + 1;

        while (notes[nextIndex] === "-") {
            extraBeats++;
            nextIndex++;
        }

        if (extraBeats > 0 && notes[nextIndex] === "(") {
            let repeatedChord = [];
            let j = nextIndex + 1;

            while (j < notes.length && notes[j] !== ")") {
                repeatedChord.push(notes[j]);
                j++;
            }

            const originalChord = groupSections.flat();

            if (
                j < notes.length &&
                repeatedChord.join(" ") === originalChord.join(" ")
            ) {
                i = j;
            }
        }

        const sectionDuration =
    (beatDuration * (extraBeats + 1)) / groupSections.length;

        for (const section of groupSections) {
            for (const note of section) {
                playNote(note, sectionDuration);
            }

            await new Promise(resolve =>
                setTimeout(resolve, sectionDuration)
            );
        }

        insideGroup = false;
        continue;
    }

    if (insideGroup) {
        if (item === ",") {
            groupSections.push(currentSection);
            currentSection = [];
        } else {
            currentSection.push(item);
        }

        continue;
    }

    const underscoreCount = (item.match(/_+$/) || [""])[0].length;
const adjustedDuration = beatDuration / (2 ** underscoreCount);
const cleanItem = item.replace(/_+$/, "");

if (cleanItem === ",") {
    await new Promise(resolve => setTimeout(resolve, adjustedDuration));
    continue;
}

const heldMatch = cleanItem.match(/^(.+?)(-+)\1$/);

const noteItem = heldMatch ? heldMatch[1] : item;
const hyphenCount = heldMatch ? heldMatch[2].length : 0;

const noteDuration = beatDuration * (hyphenCount + 1);



const finalDuration = noteDuration / (2 ** underscoreCount);

await playNote(noteItem, noteDuration);

await new Promise(resolve =>
    setTimeout(resolve, finalDuration)
);
}
stopMetronome();
});

const pianoKeyboard = document.getElementById("piano-keyboard");
const activeNotes = new Map();

pianoKeyboard.addEventListener("pointerdown", async function(event) {
    const key = event.target.closest(".white-key, .black-key");

    if (!key || !piano) return;

    event.preventDefault();
    await audioContext.resume();

    const note = piano.play(
        key.dataset.note,
        audioContext.currentTime,
        { duration: 30 }
    );

    activeNotes.set(event.pointerId, note);
});

function stopPianoNote(event) {
    const note = activeNotes.get(event.pointerId);

    if (note) {
        note.stop();
        activeNotes.delete(event.pointerId);
    }
}

pianoKeyboard.addEventListener("pointerup", stopPianoNote);
pianoKeyboard.addEventListener("pointercancel", stopPianoNote);
window.addEventListener("pointerup", stopPianoNote);
window.addEventListener("pointercancel", stopPianoNote);

const pianoNotes = [
    "C", "C#", "D", "D#", "E", "F",
    "F#", "G", "G#" , "A", "A#", "B"
];

let whiteKeyCount = 0;

for (let midi = 21; midi <= 108; midi++) {
    const note = pianoNotes[midi % 12];
    const octave = Math.floor(midi / 12) - 1;

    const key = document.createElement("div");

    if (note.includes("#")) {
        key.classList.add("black-key");
        key.style.left = `${whiteKeyCount * 85 - 20}px`;
    } else {
        key.classList.add("white-key");
        whiteKeyCount++;
    }

    key.dataset.note = note + octave;
    key.textContent = note;

    pianoKeyboard.appendChild(key);
}
document.getElementById("translate-button").addEventListener("click", function() {
    console.log("TRANSLATE BUTTON CLICKED");

    const input = document.getElementById("note-input").value.trim();
    console.log("INPUT RECEIVED:", input);

    const notes = input.match(/[()]|[^()\s]+/g) || [];

    const noteToCode = {
    "C": "1",
    "D": "2",
    "E": "3",
    "F": "4",
    "G": "5",
    "A": "6",
    "B": "7",

    "C#": "1.5",
    "D#": "2.5",
    "F#": "4.5",
    "G#": "5.5",
    "A#": "6.5",

    "Db": "1.5",
    "Eb": "2.5",
    "Gb": "4.5",
    "Ab": "5.5",
    "Bb": "6.5"
};

    let translated = [];
let insideGroup = false;

for (const note of notes) {

    if (note === "(") {
        if (insideGroup) {
            translated = ["Error: Nested groups are not allowed."];
            break;
        }

        insideGroup = true;
        translated.push("(");
        continue;
    }

    if (note === ")") {
        if (!insideGroup) {
            translated = ["Error: Unmatched closing bracket."];
            break;
        }

        insideGroup = false;
        translated.push(")");
        continue;
    }

    const match = note.match(/^([A-G][#b]?)([0-8])$/);

    if (!match || !noteToCode[match[1]]) {
        translated = ["Invalid note: " + note];
        break;
    }

    translated.push(noteToCode[match[1]] + "'" + match[2]);
}

if (insideGroup && translated.length > 0 &&
    !translated[0].startsWith("Error:")) {
    translated = ["Error: Missing closing bracket."];
}

    console.log("TRANSLATED RESULT:", translated);

    document.getElementById("translation-output").textContent =
        translated.join(" ");
});

const themeSelector = document.getElementById("piano-theme");

const themes = {
    christmas: ["#16803c", "#c62828", "yellow"],
    newyear: ["#000080", "#d4af37", "#ffffff"],
valentines: ["#ff69b4", "#8b0000", "#ffffff"],
stpatricks: ["#009b3a", "#006400", "#ffffff"],
halloween: ["#ff8c00", "#222222", "#ffffff"],
    winter: ["#bde0fe", "#1d3557", "#ffffff"],
    spring: ["#ffc0cb", "#90ee90", "#6d597a"],
    summer: ["#ffd700", "#00bcd4", "#ffffff"],
    autumn: ["#c65d25", "#702963", "#ffd700"],
    pastel: ["#ffc8dd", "#cdb4db", "#6d597a"],
    gold: ["#d4af37", "#222222", "#ffffff"],
    halloween: ["#ff8c00", "#222222", "#ffffff"],
    classic: ["#ffffff", "#000000", "#b4b4b4"]
};
const gradientThemes = {
    christmas: ["#c62828", "#16803c", "#bdd9bf"],
    winter: ["#1d3557", "#bde0fe", "#eaf4ff"],
    spring: ["#90ee90", "#ffc0cb", "#f1fff0"],
    summer: ["#00bcd4", "#ffd700", "#fff8dc"],
    autumn: ["#702963", "#c65d25", "#f8e8dc"],
    pastel: ["#cdb4db", "#ffc8dd", "#fceeff"],
    gold: ["#222222", "#d4af37", "#fff5d6"],
    halloween: ["#222222", "#ff8c00", "#fff0dc"],
    classic: ["#000000", "#ffffff", "#ffffff"],
    newyear: ["#000080", "#d4af37", "#f0f0ff"],
    valentines: ["#8b0000", "#ff69b4", "#ffeaf2"],
    stpatricks: ["#006400", "#009b3a", "#e5f5e8"]
};

function getCurrentSeason() {
    const today = new Date();
    const month = today.getMonth() + 1;
    const day = today.getDate();

    if ((month === 3 && day >= 20) || month === 4 || month === 5 || (month === 6 && day < 21)) {
        return "spring";
    }

    if ((month === 6 && day >= 21) || month === 7 || month === 8 || (month === 9 && day < 22)) {
        return "summer";
    }

    if ((month === 9 && day >= 22) || month === 10 || month === 11 || (month === 12 && day < 21)) {
        return "autumn";
    }

    return "winter";
}

themeSelector.addEventListener("change", function() {
    let selectedTheme = themeSelector.value;
if (selectedTheme === "creators-choice") {
    const today = new Date();
    const month = today.getMonth() + 1;
    const day = today.getDate();

    selectedTheme = getCurrentSeason();

    if (month === 1 && day <= 15) selectedTheme = "newyear";
    if (month === 2 && day <= 15) selectedTheme = "valentines";
    if (month === 3 && day >= 16) selectedTheme = "stpatricks";
    if (month === 10 && day >= 16) selectedTheme = "halloween";
    if (month === 12 && day >= 16) selectedTheme = "christmas";
}
    if (selectedTheme === "seasonal") {
        selectedTheme = getCurrentSeason();
    }

    const colors = themes[selectedTheme];

    if (!colors) return;

    document.documentElement.style.setProperty("--white-key-color", colors[0]);
    document.documentElement.style.setProperty("--black-key-color", colors[1]);
    document.documentElement.style.setProperty("--note-color", colors[2]);
const gradient = gradientThemes[selectedTheme];

if (gradient) {
    document.documentElement.style.setProperty("--gradient-top", gradient[0]);
    document.documentElement.style.setProperty("--gradient-middle", gradient[1]);
    document.documentElement.style.setProperty("--gradient-bottom", gradient[2]);
}
});

const whiteColorPicker = document.getElementById("white-key-color");
const blackColorPicker = document.getElementById("black-key-color");
const noteColorPicker = document.getElementById("note-color");

whiteColorPicker.addEventListener("input", function() {
    document.documentElement.style.setProperty(
        "--white-key-color", whiteColorPicker.value
    );
    themeSelector.value = "custom";
});

blackColorPicker.addEventListener("input", function() {
    document.documentElement.style.setProperty(
        "--black-key-color", blackColorPicker.value
    );
    themeSelector.value = "custom";
});

noteColorPicker.addEventListener("input", function() {
    document.documentElement.style.setProperty(
        "--note-color", noteColorPicker.value
    );
    themeSelector.value = "custom";
});