"use strict";
const bellSheets = [
  "sunbells",
  "moonbells",
  "forgebells",
  "starbells",
  "waybells",
  "greatbells",
  "wild1",
  "wild2",
  "wild3",
  "wild4",
  "switchbells",
  "keybells1",
  "keybells2",
  "keybells3",
];
// One quartet per world, in bounce / blast / dash / call order.
const instruments = [
  { name: "Desk bell", sound: "desk", gain: 0.32, crop: [47, 77, 533, 525] },
  { name: "Cowbell", sound: "cow", gain: 0.46, crop: [689, 17, 503, 608] },
  { name: "Bicycle bell", sound: "bike", gain: 0.32, crop: [38, 718, 561, 490] },
  { name: "School bell", sound: "school", gain: 0.28, crop: [707, 637, 468, 604] },
  { name: "Singing bowl", sound: "bowl", gain: 0.34, crop: [64, 68, 502, 538] },
  { name: "Temple bell", sound: "temple", gain: 0.42, crop: [692, 5, 495, 611] },
  { name: "Wind bell", sound: "windbell", gain: 0.31, crop: [130, 638, 368, 614] },
  { name: "Sleigh bell", sound: "sleigh", gain: 0.29, crop: [632, 671, 595, 560] },
  { name: "Boxing bell", sound: "boxing", gain: 0.33, crop: [61, 80, 537, 532] },
  { name: "Train bell", sound: "train", gain: 0.31, crop: [632, 35, 604, 577] },
  { name: "Fire alarm", sound: "alarm", gain: 0.23, crop: [68, 644, 481, 586] },
  { name: "Telephone", sound: "phone", gain: 0.24, crop: [653, 665, 559, 576] },
  { name: "Crystal bell", sound: "crystal", gain: 0.32, crop: [66, 62, 502, 508] },
  { name: "Cathedral bell", sound: "cathedral", gain: 0.41, crop: [663, 10, 547, 600] },
  { name: "Tubular bells", sound: "tubes", gain: 0.3, crop: [77, 639, 469, 598] },
  { name: "Wedding bells", sound: "wedding", gain: 0.24, crop: [621, 678, 621, 545] },
  { name: "Alarm clock", sound: "wakeup", gain: 0.235, crop: [95, 12, 454, 571] },
  { name: "Doorbell", sound: "door", gain: 0.28, crop: [720, 0, 439, 601] },
  { name: "Ship’s bell", sound: "ship", gain: 0.32, crop: [76, 613, 475, 641] },
  { name: "Liberty Bell", sound: "liberty", gain: 0.385, crop: [676, 635, 530, 591] },
  { name: "Daybreak", sound: "daybreak", gain: 0.38, crop: [60, 9, 526, 613] },
  { name: "Moondrop", sound: "moondrop", gain: 0.28, crop: [650, 6, 561, 617] },
  { name: "Fireheart", sound: "fireheart", gain: 0.46, crop: [50, 630, 546, 624] },
  { name: "Eclipse", sound: "eclipse", gain: 0.34, crop: [649, 630, 551, 624] },
  // Wild sets are grouped by stage number, one bell from each world.
  { name: "Bee bell", sound: "hive", gain: 0.29, crop: [43, 52, 563, 557] },
  { name: "Lily bell", sound: "lily", gain: 0.33, crop: [640, 9, 557, 585] },
  { name: "Tram bell", sound: "tram", gain: 0.31, crop: [64, 634, 516, 597] },
  { name: "Comet bell", sound: "comet", gain: 0.31, crop: [651, 639, 545, 594] },
  { name: "Alpine bell", sound: "alpine", gain: 0.34, crop: [35, 11, 558, 603] },
  { name: "Frog bell", sound: "frog", gain: 0.39, crop: [646, 16, 565, 598] },
  { name: "Storm bell", sound: "thunder", gain: 0.44, crop: [40, 629, 542, 619] },
  { name: "Airship bell", sound: "airship", gain: 0.31, crop: [620, 642, 611, 604] },
  { name: "Carillon", sound: "carillon", gain: 0.34, crop: [109, 0, 411, 587] },
  { name: "Moth bell", sound: "moth", gain: 0.28, crop: [618, 28, 617, 549] },
  { name: "Lava bell", sound: "lava", gain: 0.45, crop: [59, 618, 516, 627] },
  { name: "Rose bell", sound: "rose", gain: 0.4, crop: [674, 605, 505, 646] },
  { name: "Buoy bell", sound: "buoy", gain: 0.4, crop: [89, 0, 472, 618] },
  { name: "Ferris bell", sound: "ferris", gain: 0.26, crop: [681, 7, 491, 611] },
  { name: "Signal bell", sound: "signal", gain: 0.29, crop: [89, 628, 480, 619] },
  { name: "Snow bell", sound: "snow", gain: 0.32, crop: [677, 632, 491, 604] },
  { name: "Lift bell", sound: "winch", gain: 0.34, crop: [97, 11, 458, 595] },
  { name: "Bloom bell", sound: "bloom", gain: 0.32, crop: [678, 21, 509, 574] },
  { name: "Ferry bell", sound: "paddle", gain: 0.41, crop: [41, 629, 570, 620] },
  { name: "Frost bell", sound: "frost", gain: 0.29, crop: [678, 629, 507, 615] },
  { name: "Apple bell", sound: "apple", gain: 0.36, crop: [89, 27, 481, 577] },
  { name: "Acorn bell", sound: "acorn", gain: 0.39, crop: [712, 19, 438, 578] },
  { name: "Piston bell", sound: "piston", gain: 0.38, crop: [46, 639, 543, 597] },
  { name: "Crescent bell", sound: "crescent", gain: 0.33, crop: [653, 638, 555, 599] },
  { name: "Mill bell", sound: "mill", gain: 0.36, crop: [84, 25, 470, 592] },
  { name: "Dew bell", sound: "dew", gain: 0.31, crop: [633, 19, 604, 592] },
  { name: "Dynamo bell", sound: "dynamo", gain: 0.37, crop: [72, 642, 486, 593] },
  { name: "Zephyr bell", sound: "zephyr", gain: 0.32, crop: [629, 636, 615, 600] },
  { name: "Hourglass bell", sound: "hourglass", gain: 0.34, crop: [104, 5, 445, 607] },
  { name: "Spider bell", sound: "spider", gain: 0.32, crop: [662, 11, 518, 591] },
  { name: "Magma bell", sound: "magma", gain: 0.4, crop: [67, 632, 513, 605] },
  { name: "Crown bell", sound: "crown", gain: 0.38, crop: [649, 627, 536, 617] },
];
const vaultNames = [
  "Cider Cellar",
  "Windmill Loft",
  "Clock Vault",
  "Acorn Hall",
  "Dewdrop Grotto",
  "Silk Library",
  "Piston Pit",
  "Dynamo Lab",
  "Lava Locks",
  "Moon Well",
  "Cloud Harbor",
  "Crown Treasury",
];
const switchNames = ["Lift", "Bloom", "Ferry", "Frost"];
const switchColors = ["#53fff1", "#acff57", "#ff957c", "#95eaff"];
const vaultId = (stage) => wildId(stage) + 20;
const vaultStage = (id) => wildScene(id - 20);
// Scenes 0 to 11 are stages in map order, followed by the four races.
function wildId(scene) {
  return scene >= 12 ? 24 + scene : 24 + (scene % 3) * 4 + Math.floor(scene / 3);
}
function wildScene(id) {
  return id >= 36 ? id - 24 : (id % 4) * 3 + Math.floor((id - 24) / 4);
}
const bellColors = ["#7bff98", "#ffae54", "#5fffee", "#ff97de"];
const bellVerbs = ["Bounce", "Blast", "Dash", "Call"];
const petNames = ["Chirp", "Jelly", "Click", "Wisp"];

const audioBytes = (str) => {
  const raw = atob(str),
    data = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
  return data;
};
function bellSample(ac, id) {
  const data = new Int16Array(audioBytes(soundData[id]).buffer);
  const buf = ac.createBuffer(1, data.length, 32000);
  const channel = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) channel[i] = data[i] / 32768;
  return buf;
}
