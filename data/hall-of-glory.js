// ================================================================
// HALL OF GLORY + BEER MILE — all-time lists, newest first.
// Used by index.html (the Commish Note). Photos live in Photos/.
//
// After a season: add the new champion at the TOP of `champions`,
// and the new Beer Mile result at the TOP of `beerMile`.
//
// color: the name-label color on the card — gold | silver | bronze | green | blue
// ================================================================

FFB.hallOfGlory = {
  champions: [
    { year: 2026, name: 'Sydney Sweeney', color: 'gold', img: 'Photos/sydneysweeney.jpg' },
    { year: 2025, name: 'Zach Akins', color: 'gold', img: 'Photos/zach1.JPG' },
    { year: 2024, name: 'Erik Hermansen', color: 'gold', img: 'Photos/Erik2024.jpg' },
    { year: 2023, name: 'Steve Carroll', color: 'silver', img: 'Photos/Steve2023.jpg' },
    { year: 2022, name: 'Steve Carroll', color: 'bronze', img: 'Photos/Steve2022.JPG' },
    { year: 2021, name: 'Ryan Bailey', color: 'green', img: 'Photos/Bailey2021.jpg' },
    { year: 2020, name: 'Erik Hermansen', color: 'blue', img: 'Photos/Erik2020.jpg' },
    { year: 2019, name: 'Zach Akins', color: 'blue', img: 'Photos/zach2.jpeg' },
    { year: 2018, name: 'Commish', color: 'blue', img: 'Photos/commish2.jpg' },
  ],

  // time is free text — shown as-is under the name.
  beerMile: [
    { year: 2026, name: 'Erik Hermansen', time: 'SHORT', img: 'Photos/Erik2020.jpg' },
    { year: 2025, name: 'Ryan Bailey', time: 'CURSED', img: 'Photos/bailey1.JPG' },
    { year: 2024, name: 'Ben Peters', time: 'DOCTOR SAID QUIT', img: 'Photos/quitter.jpg' },
    { year: 2023, name: 'Don Heimer', time: '👑8 min 58 sec👑', img: 'Photos/donbeermile.jpg' },
    { year: 2022, name: 'Stock', time: '15 min 25 sec', img: 'Photos/stonkbeermile.JPG' },
    { year: 2021, name: 'Joe Higgins', time: 'QUITTER', img: 'Photos/crybaby.jpg' },
    { year: 2020, name: 'Spencer Barrett', time: '~13 min', img: 'Photos/spencerbeermile.JPG' },
    { year: 2019, name: 'Alec Todryk', time: '9 min 44 sec', img: 'Photos/alecbeermile.jpg' },
    { year: 2018, name: 'Ryan Bailey', time: '~12 min (PUKED)', img: 'Photos/baileybeermile.jpg' },
  ],
};
