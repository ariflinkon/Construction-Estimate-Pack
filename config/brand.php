<?php

// What the software looks like until an administrator chooses something else on geckox.net (App\Support\Brand).
return [
    'name' => 'এস্টিমেট প্যাক', 'name_en' => 'Estimate Pack',
    'title' => 'কনস্ট্রাকশন এস্টিমেট ও BOQ প্রো', 'title_en' => 'Construction Estimate & BOQ Pro',

    // The two colours in resources/css/app.css.
    'main' => '#1B4F8A', 'accent' => '#FFB703',
    // The two colours of public/favicon.svg, written the same way.
    'sign' => ['#2A4E45', '#D8FF85'],
    'ground' => '#F3F5F8', 'ink' => '#101828', 'sunk' => '#E9EEF4',

    // The shade of the bar of a phone, and of the ground the supporting colour stands on.
    'bar' => 'deep',

    // Words are written in the supporting colour: WCAG asks 4.5.
    'accent_contrast' => 4.5,

    // Which variables of the style sheet take which shade (Brand::shades). Warning colours and charts say something and stay.
    'css' => [
        'light' => ['brand' => 'main', 'signal' => 'accent', 'note-wash' => 'wash', 'rail' => 'deep', 'mark-main' => 'main', 'mark-accent' => 'accent'],
        'dark' => ['brand' => 'night', 'on-brand' => 'deep', 'signal' => 'accent', 'note-wash' => 'night_wash', 'rail' => 'black', 'mark-main' => 'main', 'mark-accent' => 'accent'],
    ],

    // Main: buttons, links and the menu. Accent: the sign and what should catch the eye.
    'themes' => [
        ['name' => 'Blueprint and helmet', 'main' => '#1B4F8A', 'accent' => '#FFB703'],
        ['name' => 'Forest and lime', 'main' => '#2A4E45', 'accent' => '#D8FF85'],
        ['name' => 'Slate and orange', 'main' => '#36454F', 'accent' => '#FFA94D'],
        ['name' => 'Brick', 'main' => '#7E3324', 'accent' => '#FFD9A0'],
        ['name' => 'Petrol', 'main' => '#0F5560', 'accent' => '#9BE8DC'],
        ['name' => 'Plum', 'main' => '#5B2A54', 'accent' => '#F6C9EC'],
        ['name' => 'Olive', 'main' => '#4A5320', 'accent' => '#E9F08A'],
        ['name' => 'Indigo', 'main' => '#3A3A8C', 'accent' => '#C9D2FF'],
    ],
];
