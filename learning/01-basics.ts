// =====================================================================
// LESSON 1: TypeScript basics
// Run this file with:   node learning/01-basics.ts
//
// Lines starting with // are COMMENTS. The computer ignores them;
// they're notes for humans.
// =====================================================================


// ---------------------------------------------------------------------
// 1. PRINTING: how a program "talks" to you
// ---------------------------------------------------------------------
// console.log(...) prints whatever is inside the parentheses to the terminal.
// Text goes inside quotes "like this". Text is called a STRING.

console.log("Namaste! Lesson 1 is running.");


// ---------------------------------------------------------------------
// 2. VARIABLES: named boxes that hold a value
// ---------------------------------------------------------------------
// `const` creates a box whose value can NEVER be replaced.
// `let`   creates a box whose value CAN be replaced later.
// Rule of thumb: use `const` by default; use `let` only when you must.
//
// The part after the colon (`: string`, `: number`) is the TYPE.
// That's what the "Type" in TypeScript means: you label what kind
// of value goes in the box, and your editor warns you if you break the rule.

const city: string = "Kathmandu";      // string  = text
const latitude: number = 27.7;         // number  = any number (whole or decimal)
const isCapital: boolean = true;       // boolean = only true or false

let alertsSentToday: number = 0;       // `let` because this will change
alertsSentToday = alertsSentToday + 1; // now it's 1

console.log(city, latitude, isCapital, alertsSentToday);

// Try it: uncomment (remove the // from) the next line and run the file again.
// You'll get an error, because a `const` box can't be refilled.
// city = "Pokhara";


// ---------------------------------------------------------------------
// 3. OBJECTS: group related values under one name
// ---------------------------------------------------------------------
// An object holds several named values called PROPERTIES, written as
// { name: value, name: value }. It looks almost exactly like the JSON
// you saw from the USGS API, because JSON was based on this syntax.
//
// First we describe the SHAPE of an earthquake with a `type`.
// Think of it as a blueprint: "every Earthquake must have these 3 things."

type Earthquake = {
  place: string;
  magnitude: number;
  distanceKm: number;   // distance from the user
  depthKm: number;     // optional property (may or may not be present)
};

// Now create an actual earthquake that follows the blueprint:
const quake1: Earthquake = {
  place: "67 km WNW of Mangan, India",
  magnitude: 5.3,
  distanceKm: 260,
  depthKm: 10,
};

// Read a property with a dot:  objectName.propertyName
console.log("Place:", quake1.place);
console.log("Magnitude:", quake1.magnitude);
console.log("Distance:", quake1.distanceKm, "km");

// ---------------------------------------------------------------------
// 4. ARRAYS: an ordered list of values
// ---------------------------------------------------------------------
// Written with square brackets [ ... ], items separated by commas.
// `Earthquake[]` is the type: "a list of Earthquake objects".

const quakes: Earthquake[] = [
  quake1,
  { place: "Gorkha, Nepal", magnitude: 4.8, distanceKm: 80, depthKm: 15 },
  { place: "Dolakha, Nepal", magnitude: 4.5, distanceKm: 120, depthKm: 12 },
  { place: "far away", magnitude: 6.0, distanceKm: 400, depthKm: 20 }  // <-- your exercise: add this quake,
];

console.log("Number of quakes:", quakes.length);  // .length = how many items
console.log("First quake:", quakes[0].place);     // positions start at 0, not 1!


// ---------------------------------------------------------------------
// 5. FUNCTIONS: reusable recipes
// ---------------------------------------------------------------------
// A function takes INPUTS (parameters), does work, and RETURNS an output.
// Here: input = an earthquake; output = true/false "is it near the user?"
//
//   function name(input: InputType): OutputType { ...body... }

function isNearby(quake: Earthquake): boolean {
  return quake.distanceKm <= 100;   // our product decision: 100 km = "near you"
}

console.log("Is Gorkha quake nearby?", isNearby(quakes[1]));  // true
console.log("Is Mangan quake nearby?", isNearby(quakes[0]));  // false


// ---------------------------------------------------------------------
// 6. IF / ELSE: making decisions
// ---------------------------------------------------------------------
// This function puts our ALERT RULE from REQUIREMENTS.md into code:
//   alert if magnitude >= 4.5 within 150 km, OR magnitude >= 5.5 anywhere.
// `&&` means AND, `||` means OR.

function shouldAlert(quake: Earthquake): boolean {
  if (quake.magnitude >= 4.5 && quake.distanceKm <= 150) {
    return true;
  } else if (quake.magnitude >= 5.5) {
    return true;
  } else {
    return false;
  }
}

// ---------------------------------------------------------------------
// 7. LOOPS: do something for every item in a list
// ---------------------------------------------------------------------
// "for each quake in quakes, run the code between { }"
//
// The backticks ` ` create a TEMPLATE STRING: anything inside ${ }
// is replaced by its value. Handy for building messages.

for (const quake of quakes) {
  console.log(`${quake.place} (M${quake.magnitude}) → alert? ${shouldAlert(quake)}`);
}


// =====================================================================
// 🧑‍💻 EXERCISES (edit this file, then run it again)
//
// 1. Add a 4th earthquake to the `quakes` list: magnitude 6.0, 400 km away.
//    Before running, PREDICT: will shouldAlert say true or false? Why?
//
// 2. Add a property `depthKm: number` to the Earthquake type (section 3).
//    Run the file with `node`. Surprise: it still runs fine!
//    Now run the TYPE CHECKER instead:
//        npx -p typescript tsc --noEmit --strict learning/01-basics.ts
//    What does the error message say? Fix it by adding a depth to every
//    earthquake, then run the type checker again until it's silent.
// =====================================================================
