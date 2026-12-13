// server.ts
import "dotenv/config";
import { spawn } from "child_process";
import crypto5 from "crypto";
import express from "express";
import fs2 from "fs";
import http from "http";
import https from "https";
import path2 from "path";
import { fileURLToPath } from "url";

// src/data/categories.ts
var TOP_10_THIS_WEEK_ITEMS = [
  {
    id: "mb-4608692759619327304",
    title: "Bonolota Express (2026) Full HD",
    url: "/mb/4608692759619327304/bonolota-express-U4SuhvqRru5",
    path: "/mb/4608692759619327304/bonolota-express-U4SuhvqRru5",
    poster: "https://pbcdnw.aoneroom.com/image/2026/05/25/a01630f72534b75d2cce5300a6f062f2.jpg",
    quality: "1080p HD",
    views: "1.15M",
    rating: "9.0",
    language: "BANGLA",
    typeBadge: "MOVIE",
    timeAgo: "2 hours ago",
    episodePill: "\u2605 9.0",
    isPinned: true,
    isAdult: false
  },
  {
    id: "mb-8892033410571586424",
    title: "Rakky (2026) Full HD",
    url: "/mb/8892033410571586424/rakky-e1h1rGEBRAa",
    path: "/mb/8892033410571586424/rakky-e1h1rGEBRAa",
    poster: "https://pbcdnw.aoneroom.com/image/2026/09/04/8b7f02b20caac3486f23749744c0853d.jpg",
    quality: "1080p HD",
    views: "920K",
    rating: "9.3",
    language: "HINDI",
    typeBadge: "MOVIE",
    timeAgo: "3 hours ago",
    episodePill: "\u2605 9.3",
    isPinned: true,
    isAdult: false
  },
  {
    id: "mb-9195305329129668952",
    title: "Immortal [Hindi] (2026)",
    url: "/mb/9195305329129668952/immortal-hindi-6T0YySWAgXa",
    path: "/mb/9195305329129668952/immortal-hindi-6T0YySWAgXa",
    poster: "https://pbcdnw.aoneroom.com/image/2026/11/02/83e4156836daf107b627e93f8a89a5a4.jpg",
    quality: "1080p HD",
    views: "845K",
    rating: "8.5",
    language: "HINDI DUBBED",
    typeBadge: "MOVIE",
    timeAgo: "4 hours ago",
    episodePill: "\u2605 8.5",
    isPinned: true,
    isAdult: false
  },
  {
    id: "mb-4015414713902321632",
    title: "Lifeline (2026) Full HD",
    url: "/mb/4015414713902321632/lifeline-G7P5eONDCM4",
    path: "/mb/4015414713902321632/lifeline-G7P5eONDCM4",
    poster: "https://pbcdnw.aoneroom.com/image/2026/06/22/6e404dc7fbdb8f3c17c93779d7564a24.jpg",
    quality: "1080p HD",
    views: "710K",
    rating: "8.4",
    language: "BANGLA",
    typeBadge: "MOVIE",
    timeAgo: "5 hours ago",
    episodePill: "\u2605 8.4",
    isPinned: true,
    isAdult: false
  },
  {
    id: "mb-7908270876544975128",
    title: "The Paradise [Hindi] (2026)",
    url: "/mb/7908270876544975128/the-paradise-hindi-sUHGZANXbq9",
    path: "/mb/7908270876544975128/the-paradise-hindi-sUHGZANXbq9",
    poster: "https://pbcdnw.aoneroom.com/image/2026/10/16/e501cab4d8d6b2f0435692c6b4dbd7c9.jpg",
    quality: "1080p HD",
    views: "680K",
    rating: "8.6",
    language: "HINDI DUBBED",
    typeBadge: "MOVIE",
    timeAgo: "6 hours ago",
    episodePill: "\u2605 8.6",
    isPinned: true,
    isAdult: false
  },
  {
    id: "mb-3416925005618235384",
    title: "The University of Chankharpul (2026)",
    url: "/mb/3416925005618235384/the-university-of-chankharpul-weH3aSgyp44",
    path: "/mb/3416925005618235384/the-university-of-chankharpul-weH3aSgyp44",
    poster: "https://pbcdnw.aoneroom.com/image/2026/06/12/1b4cea6af67167ad8f22a7a6d58138ed.jpg",
    quality: "1080p HD",
    views: "540K",
    rating: "8.5",
    language: "BANGLA",
    typeBadge: "MOVIE",
    timeAgo: "7 hours ago",
    episodePill: "\u2605 8.5",
    isPinned: true,
    isAdult: false
  },
  {
    id: "mb-74927565810590312",
    title: "Apocalypse Z: New World [Hindi] (2026)",
    url: "/mb/74927565810590312/apocalypse-z-new-world-hindi-6D2ttOtax5",
    path: "/mb/74927565810590312/apocalypse-z-new-world-hindi-6D2ttOtax5",
    poster: "https://pbcdnw.aoneroom.com/image/2026/10/27/f148bcdc2d3b121df478e7eabf08ba65.jpg",
    quality: "1080p HD",
    views: "490K",
    rating: "8.4",
    language: "HINDI DUBBED",
    typeBadge: "MOVIE",
    timeAgo: "8 hours ago",
    episodePill: "\u2605 8.4",
    isPinned: true,
    isAdult: false
  },
  {
    id: "mb-1354349009548231896",
    title: "Sardarbarir Khela (2026)",
    url: "/mb/1354349009548231896/sardarbarir-khela-CND14OPV2C1",
    path: "/mb/1354349009548231896/sardarbarir-khela-CND14OPV2C1",
    poster: "https://pbcdnw.aoneroom.com/image/2026/05/28/b2ceafb2617f79934ee1fa42b30fdd33.jpg",
    quality: "1080p HD",
    views: "430K",
    rating: "8.2",
    language: "BANGLA",
    typeBadge: "MOVIE",
    timeAgo: "9 hours ago",
    episodePill: "\u2605 8.2",
    isPinned: false,
    isAdult: false
  },
  {
    id: "mb-331894071855836048",
    title: "Hope [Hindi] (2026)",
    url: "/mb/331894071855836048/hope-hindi-4sf1PfR4wo",
    path: "/mb/331894071855836048/hope-hindi-4sf1PfR4wo",
    poster: "https://pbcdnw.aoneroom.com/image/2026/10/28/cb3db8e5e2b8afeaa06ae0c3993f1c66.jpg",
    quality: "1080p HD",
    views: "390K",
    rating: "8.3",
    language: "HINDI DUBBED",
    typeBadge: "MOVIE",
    timeAgo: "10 hours ago",
    episodePill: "\u2605 8.3",
    isPinned: false,
    isAdult: false
  },
  {
    id: "mb-7074418260741445832",
    title: "Extraordinary Attorney Woo (2022)",
    url: "/mb/7074418260741445832/extraordinary-attorney-woo-english-Uev4xGsUAq8",
    path: "/mb/7074418260741445832/extraordinary-attorney-woo-english-Uev4xGsUAq8",
    poster: "https://pbcdnw.aoneroom.com/image/2026/01/26/2c9bdba03be15aff773899a1ee0cdd06.jpg",
    quality: "1080p HD",
    views: "880K",
    rating: "8.9",
    language: "KOREAN",
    typeBadge: "SERIES",
    timeAgo: "11 hours ago",
    episodePill: "S01 Complete",
    isPinned: true,
    isAdult: false
  }
];
var ALL_CATEGORIES = [
  // CinePulse Main Channels & Home Shelves
  { label: "Home", bnLabel: "\u09B9\u09CB\u09AE \u09AA\u09C7\u0987\u099C (CinePulse)", path: "/", group: "zone" },
  { label: "Trending", bnLabel: "\u09B8\u09AC\u099A\u09C7\u09DF\u09C7 \u099C\u09A8\u09AA\u09CD\u09B0\u09BF\u09DF (Trending)", path: "/mostwatch/7d", group: "zone" },
  { label: "Movie", bnLabel: "\u09B8\u0995\u09B2 \u09AA\u09C2\u09B0\u09CD\u09A3\u09A6\u09C8\u09B0\u09CD\u0998\u09CD\u09AF \u09AE\u09C1\u09AD\u09BF", path: "/type/movies", group: "zone" },
  { label: "TV Show", bnLabel: "\u099F\u09BF\u09AD\u09BF \u09B6\u09CB \u0993 \u0993\u09DF\u09C7\u09AC \u09B8\u09BF\u09B0\u09BF\u099C", path: "/type/series", group: "zone" },
  { label: "Animation", bnLabel: "\u0985\u09CD\u09AF\u09BE\u09A8\u09BF\u09AE\u09C7\u09B6\u09A8 \u0993 \u0985\u09CD\u09AF\u09BE\u09A8\u09BF\u09AE\u09C7", path: "/anime", group: "zone" },
  { label: "Trending Drama", bnLabel: "\u099F\u09CD\u09B0\u09C7\u09A8\u09CD\u09A1\u09BF\u0982 \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE \u09B8\u09BF\u09B0\u09BF\u099C", path: "/category/trending-drama", group: "zone" },
  { label: "Trending in Indian Cinema", bnLabel: "\u0987\u09A8\u09CD\u09A1\u09BF\u09DF\u09BE\u09A8 \u09B8\u09BF\u09A8\u09C7\u09AE\u09BE \u099F\u09CD\u09B0\u09C7\u09A8\u09CD\u09A1\u09BF\u0982", path: "/category/indian-cinema", group: "zone" },
  { label: "Trending Bengali Movies", bnLabel: "\u099F\u09CD\u09B0\u09C7\u09A8\u09CD\u09A1\u09BF\u0982 \u09AC\u09BE\u0982\u09B2\u09BE \u09AE\u09C1\u09AD\u09BF \u0993 \u09A8\u09BE\u099F\u0995", path: "/language/bangla", group: "zone" },
  { label: "\u{1F525}Hot Short TV", bnLabel: "\u09B9\u099F \u09B6\u09B0\u09CD\u099F \u099F\u09BF\u09AD\u09BF \u09B0\u09BF\u09B2\u09B8", path: "/category/short-tv", group: "zone" },
  { label: "Asian Drama", bnLabel: "\u0995\u09CB\u09B0\u09BF\u09DF\u09BE\u09A8 \u0993 \u098F\u09B6\u09BF\u09DF\u09BE\u09A8 \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE", path: "/drama", group: "zone" },
  { label: "Western TV", bnLabel: "\u0993\u09DF\u09C7\u09B8\u09CD\u099F\u09BE\u09B0\u09CD\u09A8 \u0993 \u09B9\u09B2\u09BF\u0989\u09A1 \u099F\u09BF\u09AD\u09BF \u09B6\u09CB", path: "/category/western-tv", group: "zone" },
  { label: "Anime in Hindi", bnLabel: "\u09B9\u09BF\u09A8\u09CD\u09A6\u09BF \u09A1\u09BE\u09AC\u09BF\u0982 \u0985\u09CD\u09AF\u09BE\u09A8\u09BF\u09AE\u09C7", path: "/category/anime-hindi", group: "zone" },
  { label: "Popular Anime", bnLabel: "\u09B8\u09C7\u09B0\u09BE \u099C\u09A8\u09AA\u09CD\u09B0\u09BF\u09DF \u0985\u09CD\u09AF\u09BE\u09A8\u09BF\u09AE\u09C7", path: "/genre/animation", group: "zone" },
  { label: "Indian Drama", bnLabel: "\u0987\u09A8\u09CD\u09A1\u09BF\u09DF\u09BE\u09A8 \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE \u0993 \u09B8\u09BF\u09B0\u09BF\u09DF\u09BE\u09B2", path: "/category/indian-drama", group: "zone" },
  { label: "Ongoing Series", bnLabel: "\u099A\u09B2\u09AE\u09BE\u09A8 \u09A8\u09A4\u09C1\u09A8 \u098F\u09AA\u09BF\u09B8\u09CB\u09A1", path: "/ongoing", group: "zone" },
  { label: "Coming Soon", bnLabel: "\u0986\u09AA\u0995\u09BE\u09AE\u09BF\u0982 \u09A8\u09A4\u09C1\u09A8 \u09AE\u09C1\u09AD\u09BF", path: "/upcoming", group: "zone" },
  { label: "Midnight 18+ Zone", bnLabel: "\u09AE\u09BF\u09A1\u09A8\u09BE\u0987\u099F \u09E7\u09EE+ \u0986\u09A8\u09B8\u09C7\u09A8\u09CD\u09B8\u09B0\u09A1", path: "/adult18plus", group: "zone", isAdult: true },
  // MovieBox Regional & Language Shelves
  { label: "Trending Bengali", bnLabel: "\u09AC\u09BE\u0982\u09B2\u09BE \u09AE\u09C1\u09AD\u09BF \u0993 \u09A8\u09BE\u099F\u0995", path: "/language/bangla", group: "language" },
  { label: "Bangla Dubbed", bnLabel: "\u09AC\u09BE\u0982\u09B2\u09BE \u09A1\u09BE\u09AC\u09BF\u0982 (Bengali Dub)", path: "/language/bangla-dubbed", group: "language" },
  { label: "Bollywood Movie", bnLabel: "\u09AC\u09B2\u09BF\u0989\u09A1 \u09B9\u09BF\u09A8\u09CD\u09A6\u09BF \u09AE\u09C1\u09AD\u09BF", path: "/bollywood", group: "language" },
  { label: "Hindi Original", bnLabel: "\u09B9\u09BF\u09A8\u09CD\u09A6\u09BF \u0985\u09B0\u09BF\u099C\u09BF\u09A8\u09BE\u09B2", path: "/language/hindi", group: "language" },
  { label: "Hindi Dubbed", bnLabel: "\u09B9\u09BF\u09A8\u09CD\u09A6\u09BF \u09A1\u09BE\u09AC\u09BF\u0982 (Hindi Dub)", path: "/language/hindi-dubbed", group: "language" },
  { label: "South Indian Movie", bnLabel: "\u09B8\u09BE\u0989\u09A5 \u0987\u09A8\u09CD\u09A1\u09BF\u09DF\u09BE\u09A8 \u09AC\u09CD\u09B2\u0995\u09AC\u09BE\u09B8\u09CD\u099F\u09BE\u09B0", path: "/southIndian", group: "language" },
  { label: "Hollywood Movie", bnLabel: "\u09B9\u09B2\u09BF\u0989\u09A1 \u0987\u0982\u09B2\u09BF\u09B6 \u09AE\u09C1\u09AD\u09BF", path: "/language/english", group: "language" },
  { label: "Dual Audio", bnLabel: "\u09A1\u09C1\u09DF\u09BE\u09B2 \u0985\u09A1\u09BF\u0993 (Multi Audio)", path: "/language/dual-audio", group: "language" },
  { label: "Top Punjabi Movies", bnLabel: "\u09B8\u09C7\u09B0\u09BE \u09AA\u09BE\u099E\u09CD\u099C\u09BE\u09AC\u09BF \u09AE\u09C1\u09AD\u09BF", path: "/language/punjabi", group: "language" },
  { label: "Korean (K-Drama)", bnLabel: "\u0995\u09CB\u09B0\u09BF\u09DF\u09BE\u09A8 \u09AD\u09BE\u09B7\u09BE", path: "/language/korean", group: "language" },
  { label: "Tamil", bnLabel: "\u09A4\u09BE\u09AE\u09BF\u09B2 \u09AE\u09C1\u09AD\u09BF", path: "/language/tamil", group: "language" },
  { label: "Telugu", bnLabel: "\u09A4\u09C7\u09B2\u09C7\u0997\u09C1 \u09AE\u09C1\u09AD\u09BF", path: "/language/telugu", group: "language" },
  { label: "Malayalam", bnLabel: "\u09AE\u09BE\u09B2\u09BE\u09DF\u09BE\u09B2\u09BE\u09AE \u09AE\u09C1\u09AD\u09BF", path: "/language/malayalam", group: "language" },
  { label: "Kannada", bnLabel: "\u0995\u09A8\u09CD\u09A8\u09DC \u09AE\u09C1\u09AD\u09BF", path: "/language/kannada", group: "language" },
  { label: "Japanese", bnLabel: "\u099C\u09BE\u09AA\u09BE\u09A8\u09BF\u099C \u0985\u09CD\u09AF\u09BE\u09A8\u09BF\u09AE\u09C7/\u09AE\u09C1\u09AD\u09BF", path: "/language/japanese", group: "language" },
  { label: "Chinese (C-Drama)", bnLabel: "\u099A\u09BE\u09DF\u09A8\u09BF\u099C \u09AE\u09C1\u09AD\u09BF/\u09A1\u09CD\u09B0\u09BE\u09AE\u09BE", path: "/language/chinese", group: "language" },
  { label: "Turkish Drama", bnLabel: "\u09A4\u09C1\u09B0\u09CD\u0995\u09BF \u09B8\u09BF\u09B0\u09BF\u099C", path: "/language/turkish", group: "language" },
  { label: "Arabic Drama", bnLabel: "\u0986\u09B0\u09AC\u09BF \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE \u0993 \u09B8\u09BF\u09B0\u09BF\u099C", path: "/category/arabic-drama", group: "language" },
  { label: "Indonesian", bnLabel: "\u0987\u09A8\u09CD\u09A6\u09CB\u09A8\u09C7\u09B6\u09BF\u09DF\u09BE\u09A8", path: "/language/indonesian", group: "language" },
  { label: "Spanish", bnLabel: "\u09B8\u09CD\u09AA\u09CD\u09AF\u09BE\u09A8\u09BF\u09B6 \u09B8\u09BF\u09B0\u09BF\u099C", path: "/language/spanish", group: "language" },
  { label: "French", bnLabel: "\u09AB\u09B0\u09BE\u09B8\u09BF \u09AE\u09C1\u09AD\u09BF (French)", path: "/language/french", group: "language" },
  { label: "Portuguese", bnLabel: "\u09AA\u09B0\u09CD\u09A4\u09C1\u0997\u09BF\u099C \u09AE\u09C1\u09AD\u09BF", path: "/language/portuguese", group: "language" },
  { label: "Italian", bnLabel: "\u0987\u09A4\u09BE\u09B2\u09BF\u09DF\u09BE\u09A8 \u09AE\u09C1\u09AD\u09BF", path: "/language/italian", group: "language" },
  { label: "Gujarati", bnLabel: "\u0997\u09C1\u099C\u09B0\u09BE\u099F\u09BF \u09AE\u09C1\u09AD\u09BF", path: "/language/gujrati", group: "language" },
  { label: "Marathi", bnLabel: "\u09AE\u09BE\u09B0\u09BE\u09A0\u09BF \u09AE\u09C1\u09AD\u09BF", path: "/language/marathi", group: "language" },
  { label: "Malaysian", bnLabel: "\u09AE\u09BE\u09B2\u09DF\u09C7\u09B6\u09BF\u09DF\u09BE\u09A8 \u09AE\u09C1\u09AD\u09BF", path: "/language/malaysian", group: "language" },
  { label: "Vietnamese", bnLabel: "\u09AD\u09BF\u09DF\u09C7\u09A4\u09A8\u09BE\u09AE\u09BF\u099C \u09AE\u09C1\u09AD\u09BF", path: "/language/vietnamese", group: "language" },
  { label: "Other Languages", bnLabel: "\u0985\u09A8\u09CD\u09AF\u09BE\u09A8\u09CD\u09AF \u09AD\u09BE\u09B7\u09BE", path: "/language/others", group: "language" },
  // MovieBox Official Genres
  { label: "Action", bnLabel: "\u0985\u09CD\u09AF\u09BE\u0995\u09B6\u09A8", path: "/genre/action", group: "genre" },
  { label: "Thriller", bnLabel: "\u09A5\u09CD\u09B0\u09BF\u09B2\u09BE\u09B0 \u0993 \u09B8\u09BE\u09B8\u09AA\u09C7\u09A8\u09CD\u09B8", path: "/genre/thriller", group: "genre" },
  { label: "Horror", bnLabel: "\u09B9\u09B0\u09B0 \u0993 \u09AD\u09CC\u09A4\u09BF\u0995", path: "/genre/horror", group: "genre" },
  { label: "Romance", bnLabel: "\u09B0\u09CB\u09AE\u09BE\u09A8\u09CD\u099F\u09BF\u0995", path: "/genre/romance", group: "genre" },
  { label: "Comedy", bnLabel: "\u0995\u09AE\u09C7\u09A1\u09BF \u0993 \u09B9\u09BE\u09B8\u09BF\u09B0", path: "/genre/comedy", group: "genre" },
  { label: "Crime", bnLabel: "\u0995\u09CD\u09B0\u09BE\u0987\u09AE \u0993 \u0997\u09CD\u09AF\u09BE\u0982\u09B8\u09CD\u099F\u09BE\u09B0", path: "/genre/crime", group: "genre" },
  { label: "Sci-Fi", bnLabel: "\u09B8\u09BE\u09DF\u09C7\u09A8\u09CD\u09B8 \u09AB\u09BF\u0995\u09B6\u09A8", path: "/genre/sci-fi", group: "genre" },
  { label: "Adventure", bnLabel: "\u0985\u09CD\u09AF\u09BE\u09A1\u09AD\u09C7\u099E\u09CD\u099A\u09BE\u09B0", path: "/genre/adventure", group: "genre" },
  { label: "Fantasy", bnLabel: "\u09AB\u09CD\u09AF\u09BE\u09A8\u09CD\u099F\u09BE\u09B8\u09BF \u0993 \u09AE\u09CD\u09AF\u09BE\u099C\u09BF\u0995", path: "/genre/fantasy", group: "genre" },
  { label: "Superhero", bnLabel: "\u09B8\u09C1\u09AA\u09BE\u09B0\u09B9\u09BF\u09B0\u09CB \u09AE\u09C1\u09AD\u09BF", path: "/genre/superhero", group: "genre" },
  { label: "Survival", bnLabel: "\u09B8\u09BE\u09B0\u09AD\u09BE\u0987\u09AD\u09BE\u09B2 \u09A5\u09CD\u09B0\u09BF\u09B2\u09BE\u09B0", path: "/genre/survival", group: "genre" },
  { label: "Suspense", bnLabel: "\u09B8\u09BE\u09B8\u09AA\u09C7\u09A8\u09CD\u09B8 \u09AE\u09BF\u09B8\u09CD\u099F\u09CD\u09B0\u09BF", path: "/genre/suspense", group: "genre" },
  { label: "Mystery", bnLabel: "\u09B0\u09B9\u09B8\u09CD\u09AF (Mystery)", path: "/genre/mystery", group: "genre" },
  { label: "Drama Genre", bnLabel: "\u09A1\u09CD\u09B0\u09BE\u09AE\u09BE \u0993 \u0987\u09AE\u09CB\u09B6\u09A8\u09BE\u09B2", path: "/genre/drama", group: "genre" },
  { label: "Family", bnLabel: "\u09AB\u09CD\u09AF\u09BE\u09AE\u09BF\u09B2\u09BF \u09AE\u09C1\u09AD\u09BF", path: "/genre/family", group: "genre" },
  { label: "Historical", bnLabel: "\u0990\u09A4\u09BF\u09B9\u09BE\u09B8\u09BF\u0995 (Historical)", path: "/genre/historical", group: "genre" },
  { label: "War", bnLabel: "\u09AF\u09C1\u09A6\u09CD\u09A7 (War)", path: "/genre/war", group: "genre" },
  { label: "Documentary", bnLabel: "\u09A1\u0995\u09C1\u09AE\u09C7\u09A8\u09CD\u099F\u09BE\u09B0\u09BF", path: "/genre/documentary", group: "genre" },
  { label: "Biographical", bnLabel: "\u099C\u09C0\u09AC\u09A8\u09C0 (Biographical)", path: "/genre/biographical", group: "genre" },
  { label: "Music", bnLabel: "\u09AE\u09BF\u0989\u099C\u09BF\u0995\u09CD\u09AF\u09BE\u09B2 \u0993 \u0997\u09BE\u09A8", path: "/genre/music", group: "genre" },
  { label: "Musical", bnLabel: "\u09AE\u09BF\u0989\u099C\u09BF\u0995\u09CD\u09AF\u09BE\u09B2 \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE", path: "/genre/musical", group: "genre" },
  // Franchises & Curated Collections
  { label: "All Collections", bnLabel: "\u09B8\u09AC \u09AE\u09C1\u09AD\u09BF \u0995\u09BE\u09B2\u09C7\u0995\u09B6\u09A8", path: "/collections", group: "collection" },
  { label: "Marvel MCU", bnLabel: "\u09AE\u09BE\u09B0\u09CD\u09AD\u09C7\u09B2 \u09B8\u09BF\u09A8\u09C7\u09AE\u09BE\u099F\u09BF\u0995 \u0987\u0989\u09A8\u09BF\u09AD\u09BE\u09B0\u09CD\u09B8", path: "/collection/mcu-marvel-cinematic-universe", group: "collection" },
  { label: "DC Universe", bnLabel: "\u09A1\u09BF\u09B8\u09BF \u0987\u0989\u09A8\u09BF\u09AD\u09BE\u09B0\u09CD\u09B8 (DCEU)", path: "/collection/dc-universe-dceu-dcu", group: "collection" },
  { label: "Best Bangla Dubbed", bnLabel: "\u09B8\u09C7\u09B0\u09BE \u09AC\u09BE\u0982\u09B2\u09BE \u09A1\u09BE\u09AC\u09BF\u0982 \u09AE\u09C1\u09AD\u09BF", path: "/collection/best-bangla-dubbed-movies", group: "collection" },
  { label: "Top Hindi Dubbed Action", bnLabel: "\u09B8\u09C7\u09B0\u09BE \u09B9\u09BF\u09A8\u09CD\u09A6\u09BF \u09A1\u09BE\u09AC\u09BF\u0982 \u0985\u09CD\u09AF\u09BE\u0995\u09B6\u09A8", path: "/collection/top-rated-hindi-dubbed-action", group: "collection" },
  { label: "Bangla Web Series", bnLabel: "\u099C\u09A8\u09AA\u09CD\u09B0\u09BF\u09DF \u09AC\u09BE\u0982\u09B2\u09BE \u0993\u09DF\u09C7\u09AC \u09B8\u09BF\u09B0\u09BF\u099C", path: "/collection/bangla-web-series", group: "collection" },
  { label: "Korean Drama Must Watch", bnLabel: "\u09B8\u09C7\u09B0\u09BE \u0995\u09CB\u09B0\u09BF\u09DF\u09BE\u09A8 \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE", path: "/collection/korean-drama-must-watch", group: "collection" },
  { label: "South Indian Blockbusters", bnLabel: "\u09B8\u09BE\u0989\u09A5 \u09AC\u09CD\u09B2\u0995\u09AC\u09BE\u09B8\u09CD\u099F\u09BE\u09B0 \u0995\u09BE\u09B2\u09C7\u0995\u09B6\u09A8", path: "/collection/south-indian-blockbusters", group: "collection" },
  { label: "Horror Night Collection", bnLabel: "\u09B9\u09B0\u09B0 \u09A8\u09BE\u0987\u099F \u0995\u09BE\u09B2\u09C7\u0995\u09B6\u09A8", path: "/collection/horror-night", group: "collection" },
  { label: "Family Animation", bnLabel: "\u09AB\u09CD\u09AF\u09BE\u09AE\u09BF\u09B2\u09BF \u0985\u09CD\u09AF\u09BE\u09A8\u09BF\u09AE\u09C7\u09B6\u09A8 \u0995\u09BE\u09B2\u09C7\u0995\u09B6\u09A8", path: "/collection/family-animation", group: "collection" },
  { label: "Thriller & Mystery", bnLabel: "\u09B8\u09C7\u09B0\u09BE \u09A5\u09CD\u09B0\u09BF\u09B2\u09BE\u09B0 \u0995\u09BE\u09B2\u09C7\u0995\u09B6\u09A8", path: "/collection/thriller-mystery", group: "collection" }
];
var INITIAL_FALLBACK_MOVIES = {
  "/": TOP_10_THIS_WEEK_ITEMS
};

// src/utils/securityShield.ts
var CLOAK_KEY = "CP_CLOAK_v4_7x9M2pL5qW8zR1vK4jH6nB3tY0fD";
function bytesToBase64Url(bytes) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64url");
  }
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function base64UrlToBytes(b64url) {
  const clean = (b64url || "").trim();
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(clean, "base64url"));
  }
  const b64 = clean.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "===".slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i) & 255;
  }
  return out;
}
function encodeCloakToken(plainText) {
  if (!plainText) return "";
  try {
    const utf8Bytes = new TextEncoder().encode(plainText);
    const len = utf8Bytes.length;
    let nonce = 23100;
    for (let i = 0; i < len; i++) {
      nonce = (nonce << 5) - nonce + utf8Bytes[i] & 65535;
    }
    const out = new Uint8Array(len + 2);
    out[0] = nonce >>> 8 & 255;
    out[1] = nonce & 255;
    let state = (2166136261 ^ nonce) >>> 0;
    for (let i = 0; i < CLOAK_KEY.length; i++) {
      state = Math.imul(state ^ CLOAK_KEY.charCodeAt(i), 1664525) + 1013904223 >>> 0;
    }
    for (let i = 0; i < len; i++) {
      state = Math.imul(state, 1664525) + 1013904223 >>> 0;
      const kChar = CLOAK_KEY.charCodeAt(i % CLOAK_KEY.length);
      const mask = (state >>> 16 ^ kChar ^ i & 255) & 255;
      out[i + 2] = utf8Bytes[i] ^ mask;
    }
    return bytesToBase64Url(out);
  } catch {
    return "";
  }
}
function decodeCloakToken(token) {
  if (!token) return "";
  try {
    const raw = base64UrlToBytes(token);
    if (raw.length <= 2) return "";
    const nonce = (raw[0] << 8 | raw[1]) & 65535;
    const len = raw.length - 2;
    const out = new Uint8Array(len);
    let state = (2166136261 ^ nonce) >>> 0;
    for (let i = 0; i < CLOAK_KEY.length; i++) {
      state = Math.imul(state ^ CLOAK_KEY.charCodeAt(i), 1664525) + 1013904223 >>> 0;
    }
    for (let i = 0; i < len; i++) {
      state = Math.imul(state, 1664525) + 1013904223 >>> 0;
      const kChar = CLOAK_KEY.charCodeAt(i % CLOAK_KEY.length);
      const mask = (state >>> 16 ^ kChar ^ i & 255) & 255;
      out[i] = raw[i + 2] ^ mask;
    }
    return new TextDecoder("utf-8").decode(out);
  } catch {
    return "";
  }
}
function cloakApiUrl(apiPathAndQuery) {
  if (!apiPathAndQuery || apiPathAndQuery.startsWith("/_s/")) return apiPathAndQuery;
  return `/_s/g?k=${encodeCloakToken(apiPathAndQuery)}`;
}
function cloakStreamUrl(streamUrl) {
  if (!streamUrl) return "";
  if (streamUrl.startsWith("/_s/v.mp4")) return streamUrl;
  if (streamUrl.startsWith("/api/mb-stream") || streamUrl.startsWith("/api/mb-ep-stream") || streamUrl.startsWith("/api/go")) {
    return `/_s/v.mp4?k=${encodeCloakToken(streamUrl)}`;
  }
  return streamUrl;
}
function cloakImageUrl(imgUrl) {
  if (!imgUrl) return "";
  return imgUrl.trim();
}
function cloakPayloadDeep(val) {
  if (!val) return val;
  if (typeof val === "string") {
    if (val.startsWith("/api/mb-stream") || val.startsWith("/api/mb-ep-stream") || val.startsWith("/api/go")) {
      return cloakStreamUrl(val);
    }
    if (val.startsWith("/api/mb-subtitle-srt")) {
      return cloakApiUrl(val);
    }
    return val;
  }
  if (Array.isArray(val)) {
    const out = new Array(val.length);
    for (let i = 0; i < val.length; i++) {
      out[i] = cloakPayloadDeep(val[i]);
    }
    return out;
  }
  if (typeof val === "object") {
    const out = {};
    for (const k of Object.keys(val)) {
      out[k] = cloakPayloadDeep(val[k]);
    }
    return out;
  }
  return val;
}

// src/utils/timeAgo.ts
var UPLOAD_TS_STORAGE_KEY = "cp_live_upload_ts_v8";
var STATIC_SNAPSHOT_EPOCH_MS = 1793340406432;
var uploadTimestampRegistry = /* @__PURE__ */ new Map();
var registryLoaded = false;
function ensureRegistryLoaded() {
  if (registryLoaded || typeof window === "undefined") return;
  registryLoaded = true;
  try {
    const raw = window.localStorage.getItem(UPLOAD_TS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "number" && v > 0) {
          uploadTimestampRegistry.set(k, v);
        }
      }
    }
  } catch {
  }
}
var saveTimer = null;
function scheduleSaveRegistry() {
  if (typeof window === "undefined") return;
  if (saveTimer !== null) return;
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    try {
      const obj = {};
      const entries = Array.from(uploadTimestampRegistry.entries()).slice(-300);
      for (const [k, v] of entries) {
        obj[k] = v;
      }
      window.localStorage.setItem(UPLOAD_TS_STORAGE_KEY, JSON.stringify(obj));
    } catch {
    }
  }, 600);
}
function formatMinutesAgoToLabel(minutesAgo) {
  const mins = Math.max(1, Math.floor(minutesAgo));
  if (mins < 60) {
    return mins === 1 ? "1 min ago" : `${mins} mins ago`;
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  }
  const days = Math.floor(hours / 24);
  if (days < 7) {
    return days === 1 ? "1 day ago" : `${days} days ago`;
  }
  const weeks = Math.floor(days / 7);
  if (weeks < 5) {
    return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  }
  const months = Math.floor(days / 30);
  if (months < 12) {
    return months === 1 ? "1 month ago" : `${months} months ago`;
  }
  const years = Math.floor(days / 365);
  return years <= 1 ? "1 year ago" : `${years} years ago`;
}
function hashSeed(input) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
function parseViewsToNumber(viewsStr) {
  if (!viewsStr) return 0;
  const clean = String(viewsStr).toUpperCase().replace(/[^0-9.KM]/g, "");
  const num = parseFloat(clean) || 0;
  if (clean.includes("M")) return num * 1e6;
  if (clean.includes("K")) return num * 1e3;
  return num;
}
var HOT_POPULAR_KEYWORDS = [
  "bachelor point",
  "bohurupi",
  "mirzapur",
  "jailer",
  "sultan salahuddin",
  "bigg boss",
  "desu7",
  "gopal bhar",
  "pushpa",
  "avengers",
  "godzilla",
  "king",
  "squid game",
  "one piece",
  "solo leveling",
  "jujutsu",
  "demon slayer",
  "naruto",
  "borbaad",
  "taandob",
  "toofan",
  "daagi",
  "chhaava",
  "sikandar",
  "animal",
  "jawan",
  "pathaan",
  "kgf",
  "salaar",
  "kalki",
  "stree",
  "bhool bhulaiyaa",
  "marco",
  "kantara",
  "leo",
  "vikram",
  "venom",
  "deadpool",
  "love always",
  "farming life"
];
function cleanTimeAgoAndEpisode(rawTimeAgo, rawEpisodePill = "", itemSeed = "", indexHint = 0) {
  const raw = String(rawTimeAgo || "").trim();
  let episodePill = String(rawEpisodePill || "").trim();
  if (!episodePill && raw) {
    const epMatch = raw.match(
      /\b(S\d+\s*[|·•-]\s*Ep(?:isode)?\s*\d+[^\n]*|S\d+\s+Ep(?:isode)?\s*\d+[^\n]*|Ep(?:isode)?\s*\d+(?:\s*[-–]\s*\d+)?(?:\s*(?:Added|Completed|Full))?|Part\s*\d+[^\n]*)/i
    );
    if (epMatch) {
      episodePill = epMatch[1].trim();
    }
  }
  const relMatch = raw.match(
    /(\d+)\s*(sec(?:ond)?s?|min(?:ute)?s?|mins?|hr?s?|hours?|days?|weeks?|months?|years?)\s*ago/i
  );
  if (relMatch) {
    const num = Math.max(1, parseInt(relMatch[1], 10) || 1);
    const unit = relMatch[2].toLowerCase();
    if (unit.startsWith("sec")) {
      return {
        timeAgo: "1 min ago",
        episodePill,
        minutesAgo: 1
      };
    }
    if (unit.startsWith("min")) {
      return {
        timeAgo: formatMinutesAgoToLabel(num),
        episodePill,
        minutesAgo: num
      };
    }
    if (unit.startsWith("h")) {
      const mins3 = num * 60;
      return {
        timeAgo: formatMinutesAgoToLabel(mins3),
        episodePill,
        minutesAgo: mins3
      };
    }
    if (unit.startsWith("d")) {
      const mins3 = num * 1440;
      return {
        timeAgo: formatMinutesAgoToLabel(mins3),
        episodePill,
        minutesAgo: mins3
      };
    }
    if (unit.startsWith("w")) {
      const mins3 = num * 10080;
      return {
        timeAgo: formatMinutesAgoToLabel(mins3),
        episodePill,
        minutesAgo: mins3
      };
    }
    if (unit.startsWith("mo")) {
      const mins3 = num * 43200;
      return {
        timeAgo: formatMinutesAgoToLabel(mins3),
        episodePill,
        minutesAgo: mins3
      };
    }
    const mins2 = num * 525600;
    return {
      timeAgo: formatMinutesAgoToLabel(mins2),
      episodePill,
      minutesAgo: mins2
    };
  }
  if (/just\s*now|moments?\s*ago/i.test(raw)) {
    return {
      timeAgo: "1 min ago",
      episodePill,
      minutesAgo: 1
    };
  }
  if (/today/i.test(raw)) {
    return {
      timeAgo: "35 mins ago",
      episodePill,
      minutesAgo: 35
    };
  }
  if (/yesterday/i.test(raw)) {
    return {
      timeAgo: "1 day ago",
      episodePill,
      minutesAgo: 1440
    };
  }
  const yearOrDateMatch = raw.match(/\b(19\d{2}|20\d{2})(?:-\d{2}-\d{2})?\b/);
  if (yearOrDateMatch) {
    const yr = parseInt(yearOrDateMatch[1], 10);
    const h2 = hashSeed(`${itemSeed || raw}`);
    if (yr >= 2025) {
      const mins2 = 90 + h2 % 960;
      return {
        timeAgo: raw,
        episodePill,
        minutesAgo: mins2
      };
    }
    const yearsOld = Math.max(1, 2026 - yr);
    return {
      timeAgo: `${yr}`,
      episodePill,
      minutesAgo: yearsOld * 525600
    };
  }
  const seedYearMatch = String(itemSeed || "").match(/\b(19\d{2}|20[0-2]\d)\b/);
  if (seedYearMatch) {
    const yr = parseInt(seedYearMatch[1], 10);
    if (yr <= 2024) {
      const yearsOld = Math.max(1, 2026 - yr);
      return {
        timeAgo: `${yr}`,
        episodePill,
        minutesAgo: yearsOld * 525600
      };
    }
  }
  const h = hashSeed(`${itemSeed || raw}-${indexHint}`);
  const hrs = 2 + h % 36;
  const mins = hrs * 60 + (h >>> 6) % 55;
  return {
    timeAgo: formatMinutesAgoToLabel(mins),
    episodePill,
    minutesAgo: mins
  };
}
function getCanonicalTitleKey(rawTitle) {
  const cleaned = String(rawTitle || "").replace(/\[.*?\]|\(.*?\)/g, " ").replace(/[“”"']?\bweb(?:-?dl|rip)?.*$/gi, " ").replace(
    /\b(?:s\d+|season\s*\d+(?:\s*-\s*\d+)?|ep(?:isode)?\s*\d+(?:\s*-\s*\d+)?|part\s*\d+|grand\s*premiere|complete(?:d)?|added|full\s*hd|hdts|hdtc|hdcam|camrip|web-?dl|webrip|bluray|uhd|4k|2160p|1080p|720p|480p|org|original|uncut|jiohotstar|netflix|prime|hoichoi|chorki|zee5|sonyliv|multi\s*audio|dual\s*audio|multi|dual|dub(?:bed)?|sub(?:title)?s?|with\s+english\s+subtitle|not\s+available|best\s+quality|hindi|bangla|bengali|english|tamil|telugu|malayalam|kannada|korean|japanese|chinese|turkish|spanish)\b/gi,
    " "
  ).toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/g, "").trim();
  if (cleaned.length >= 2) return cleaned;
  return String(rawTitle || "").toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/g, "").trim();
}
function deduplicateMovieCards(items) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const seenPaths = /* @__PURE__ */ new Set();
  const seenSiteTitles = /* @__PURE__ */ new Set();
  const seenSitePosters = /* @__PURE__ */ new Set();
  const unique = [];
  for (const item of items) {
    if (!item || !item.title) continue;
    const pathKey = String(item.path || item.url || "").toLowerCase().replace(/\/+$/, "").trim();
    const isMovieBox = pathKey.startsWith("/mb/");
    if (isMovieBox) {
      const mbParts = pathKey.split("/").filter(Boolean);
      const mbSubjectKey = mbParts[1] ? `mb::id::${mbParts[1]}` : pathKey;
      if (seenPaths.has(mbSubjectKey)) continue;
      seenPaths.add(mbSubjectKey);
      if (pathKey) seenPaths.add(pathKey);
      unique.push(item);
      continue;
    }
    const sitePrefix = pathKey.startsWith("/mf/") ? "mf" : "mlbd";
    const titleKey = getCanonicalTitleKey(item.title);
    const siteTitleKey = titleKey ? `${sitePrefix}::${titleKey}` : "";
    const posterKey = item.poster ? String(item.poster).toLowerCase().split("?")[0].trim() : "";
    const sitePosterKey = posterKey && posterKey.startsWith("http") ? `${sitePrefix}::${posterKey}` : "";
    if (pathKey && seenPaths.has(pathKey)) continue;
    if (siteTitleKey && seenSiteTitles.has(siteTitleKey)) continue;
    if (sitePosterKey && seenSitePosters.has(sitePosterKey)) continue;
    if (pathKey) seenPaths.add(pathKey);
    if (siteTitleKey) seenSiteTitles.add(siteTitleKey);
    if (sitePosterKey) seenSitePosters.add(sitePosterKey);
    unique.push(item);
  }
  return unique;
}
function resolveLiveUploadedAtMs(item, parsedMinutesAgo, nowMs = Date.now()) {
  ensureRegistryLoaded();
  const canonicalTitle = getCanonicalTitleKey(item.title);
  const key = canonicalTitle || (item.path || item.id || item.title || "").trim();
  if (item.uploadedAtMs && item.uploadedAtMs > 0 && item.uploadedAtMs <= nowMs) {
    if (key) {
      const existing = uploadTimestampRegistry.get(key);
      if (!existing || Math.abs(existing - item.uploadedAtMs) > 12e4) {
        uploadTimestampRegistry.set(key, item.uploadedAtMs);
        scheduleSaveRegistry();
      }
    }
    return item.uploadedAtMs;
  }
  if (key) {
    const savedTs = uploadTimestampRegistry.get(key);
    if (savedTs && savedTs > 0 && savedTs <= nowMs) {
      return savedTs;
    }
  }
  const baseEpoch = Math.min(STATIC_SNAPSHOT_EPOCH_MS, nowMs);
  const anchoredTs = baseEpoch - Math.max(1, parsedMinutesAgo) * 6e4;
  if (key) {
    uploadTimestampRegistry.set(key, anchoredTs);
    scheduleSaveRegistry();
  }
  return anchoredTs;
}
function getMovieHypeMetrics(item, minutesAgoHint) {
  const titleLower = String(item.title || "").toLowerCase();
  const viewsNum = parseViewsToNumber(item.views);
  const canonicalSeed = getCanonicalTitleKey(item.title) || item.path || item.id || "cinema";
  const seed = hashSeed(canonicalSeed);
  const minsAgo = minutesAgoHint !== void 0 ? minutesAgoHint : getItemMinutesAgo(item, 0);
  const isKeywordMatch = HOT_POPULAR_KEYWORDS.some((kw) => titleLower.includes(kw));
  const is4kOrWebDl = /4k|2160p|web-dl|bluray|org|full hd/i.test(
    `${item.quality} ${item.title}`
  );
  let ratingNum = 8.1 + seed % 8 * 0.1;
  if (viewsNum >= 5e5) {
    ratingNum = 9.3 + seed % 4 * 0.1;
  } else if (viewsNum >= 12e4 || item.isPinned || isKeywordMatch) {
    ratingNum = 9 + seed % 5 * 0.1;
  } else if (viewsNum >= 4e4 || is4kOrWebDl) {
    ratingNum = 8.7 + seed % 4 * 0.1;
  }
  ratingNum = Math.min(9.6, Math.round(ratingNum * 10) / 10);
  const rating = ratingNum.toFixed(1);
  const isDhamaka = Boolean(item.isPinned) || viewsNum >= 85e3 || isKeywordMatch || ratingNum >= 9.1;
  const isHot = isDhamaka || viewsNum >= 45e3 || ratingNum >= 8.9;
  const viewsBoost = Math.min(500, Math.round(Math.log10(Math.max(10, viewsNum)) * 85));
  const ratingBoost = Math.round((ratingNum - 7.5) * 180);
  const pinnedBoost = item.isPinned ? 380 : 0;
  const keywordBoost = isKeywordMatch ? 340 : 0;
  const freshnessBoost = minsAgo <= 180 ? Math.max(40, 220 - minsAgo) : 20;
  const hypeScore = viewsBoost + ratingBoost + pinnedBoost + keywordBoost + freshnessBoost;
  return {
    rating,
    ratingNum,
    hypeScore,
    isHot,
    isDhamaka,
    hypeBadge: isHot ? "HOT" : ""
  };
}
function getItemMinutesAgo(item, indexHint = 0, nowMs = Date.now()) {
  const titleYearMatch = String(item.title || "").match(/\(?(19\d{2}|20[0-2]\d)\)?/);
  if (titleYearMatch) {
    const yr = parseInt(titleYearMatch[1], 10);
    if (yr <= 2024 && !item.episodePill) {
      return Math.max(2880, (2026 - yr) * 525600);
    }
  }
  const cleaned = cleanTimeAgoAndEpisode(
    item.timeAgo,
    item.episodePill,
    `${item.path || item.id || ""}::${item.title || ""}`,
    indexHint
  );
  const uploadedAtMs = resolveLiveUploadedAtMs(item, cleaned.minutesAgo, nowMs);
  return Math.max(1, Math.floor((nowMs - uploadedAtMs) / 6e4));
}
function normalizeMovieCardItem(item, indexHint = 0, nowMs = Date.now()) {
  const titleYearMatch = String(item.title || "").match(/\((19\d{2}|20[0-2]\d)\)/);
  const releaseYr = titleYearMatch ? parseInt(titleYearMatch[1], 10) : 0;
  const cleaned = cleanTimeAgoAndEpisode(
    item.timeAgo,
    item.episodePill,
    `${item.path || item.id || ""}::${item.title || ""}`,
    indexHint
  );
  const uploadedAtMs = resolveLiveUploadedAtMs(item, cleaned.minutesAgo, nowMs);
  const liveMinutesAgo = releaseYr > 0 && releaseYr <= 2024 && !item.episodePill ? Math.max(2880, (2026 - releaseYr) * 525600) : Math.max(1, Math.floor((nowMs - uploadedAtMs) / 6e4));
  const isExplicitDateOrYear = /^\d{4}(?:-\d{2}-\d{2})?(?:\s+Release)?$/i.test(
    String(item.timeAgo || "").trim()
  );
  const liveTimeAgo = releaseYr > 0 && releaseYr <= 2024 && !item.episodePill ? `${releaseYr}` : isExplicitDateOrYear ? String(item.timeAgo).trim() : formatMinutesAgoToLabel(liveMinutesAgo);
  const hype = getMovieHypeMetrics(
    {
      ...item,
      timeAgo: liveTimeAgo,
      episodePill: cleaned.episodePill,
      uploadedAtMs
    },
    liveMinutesAgo
  );
  return {
    ...item,
    poster: cloakImageUrl(item.poster),
    previewImage: item.previewImage ? cloakImageUrl(item.previewImage) : item.previewImage,
    uploadedAtMs,
    timeAgo: liveTimeAgo,
    episodePill: cleaned.episodePill,
    rating: item.rating || hype.rating,
    hypeScore: hype.hypeScore,
    isHot: hype.isHot,
    isDhamaka: hype.isDhamaka,
    hypeBadge: hype.hypeBadge
  };
}
function normalizeMovieCardList(items, nowMs = Date.now()) {
  const deduped = deduplicateMovieCards(items || []);
  return deduped.map((item, idx) => normalizeMovieCardItem(item, idx, nowMs));
}
function sortItemsByHotAndHype(items, nowMs = Date.now()) {
  const normalized = normalizeMovieCardList(items, nowMs);
  const mbHot = [];
  const mlbdHot = [];
  const otherHot = [];
  const tier2FreshUpload = [];
  const tier3Rest = [];
  for (const item of normalized) {
    const mins = getItemMinutesAgo(item, 0, nowMs);
    const p = String(item.path || "");
    if (item.isDhamaka || item.isHot) {
      if (p.startsWith("/mb/")) {
        mbHot.push(item);
      } else if (!p.startsWith("/mf/")) {
        mlbdHot.push(item);
      } else {
        otherHot.push(item);
      }
    } else if (mins <= 360) {
      tier2FreshUpload.push(item);
    } else {
      tier3Rest.push(item);
    }
  }
  mbHot.sort((a, b) => (b.hypeScore || 0) - (a.hypeScore || 0));
  mlbdHot.sort((a, b) => (b.hypeScore || 0) - (a.hypeScore || 0));
  otherHot.sort((a, b) => (b.hypeScore || 0) - (a.hypeScore || 0));
  tier2FreshUpload.sort((a, b) => getItemMinutesAgo(a, 0, nowMs) - getItemMinutesAgo(b, 0, nowMs));
  tier3Rest.sort((a, b) => getItemMinutesAgo(a, 0, nowMs) - getItemMinutesAgo(b, 0, nowMs));
  const interleavedHot = [];
  const maxHotLen = Math.max(mbHot.length, mlbdHot.length, otherHot.length);
  for (let i = 0; i < maxHotLen; i++) {
    if (i < mbHot.length) interleavedHot.push(mbHot[i]);
    if (i < mlbdHot.length) interleavedHot.push(mlbdHot[i]);
    if (i < otherHot.length) interleavedHot.push(otherHot[i]);
  }
  const topHotHead = interleavedHot.slice(0, 18);
  const remainingHot = interleavedHot.slice(18);
  return deduplicateMovieCards([...topHotHead, ...tier2FreshUpload, ...remainingHot, ...tier3Rest]);
}
function sortItemsByRecentUpload(items, nowMs = Date.now()) {
  const normalized = normalizeMovieCardList(items, nowMs);
  return [...normalized].sort((a, b) => {
    const mA = getItemMinutesAgo(a, 0, nowMs);
    const mB = getItemMinutesAgo(b, 0, nowMs);
    if (mA !== mB) return mA - mB;
    return (b.hypeScore || 0) - (a.hypeScore || 0);
  });
}
function sortItemsByHighRating(items, nowMs = Date.now()) {
  const normalized = normalizeMovieCardList(items, nowMs);
  return [...normalized].sort((a, b) => {
    const rA = parseFloat(a.rating || "8.0") || 8;
    const rB = parseFloat(b.rating || "8.0") || 8;
    if (rB !== rA) return rB - rA;
    return (b.hypeScore || 0) - (a.hypeScore || 0);
  });
}

// server/apiKeyStore.ts
import crypto from "crypto";
import fs from "fs";
import path from "path";
var HOUR_MS = 36e5;
var DAY_MS = 864e5;
var SUBSCRIPTION_PLANS = {
  trial1h: { id: "trial1h", label: "1-Hour Demo", durationMs: 1 * HOUR_MS, durationDays: 1 / 24, defaultDailyLimit: 300, defaultMinuteLimit: 60 },
  trial6h: { id: "trial6h", label: "6-Hour Trial", durationMs: 6 * HOUR_MS, durationDays: 6 / 24, defaultDailyLimit: 600, defaultMinuteLimit: 60 },
  trial12h: { id: "trial12h", label: "12-Hour Trial", durationMs: 12 * HOUR_MS, durationDays: 12 / 24, defaultDailyLimit: 1e3, defaultMinuteLimit: 60 },
  trial24h: { id: "trial24h", label: "24-Hour Trial", durationMs: 24 * HOUR_MS, durationDays: 1, defaultDailyLimit: 2e3, defaultMinuteLimit: 60 },
  trial3d: { id: "trial3d", label: "3-Day Trial", durationMs: 3 * DAY_MS, durationDays: 3, defaultDailyLimit: 3e3, defaultMinuteLimit: 80 },
  trial7d: { id: "trial7d", label: "7-Day Trial", durationMs: 7 * DAY_MS, durationDays: 7, defaultDailyLimit: 5e3, defaultMinuteLimit: 100 },
  "15d": { id: "15d", label: "15 Days (Unlimited)", durationMs: 15 * DAY_MS, durationDays: 15, defaultDailyLimit: 0, defaultMinuteLimit: 120 },
  "1m": { id: "1m", label: "1 Month (Unlimited)", durationMs: 30 * DAY_MS, durationDays: 30, defaultDailyLimit: 0, defaultMinuteLimit: 180 },
  "2m": { id: "2m", label: "2 Months (Unlimited)", durationMs: 60 * DAY_MS, durationDays: 60, defaultDailyLimit: 0, defaultMinuteLimit: 240 },
  "3m": { id: "3m", label: "3 Months (Unlimited)", durationMs: 90 * DAY_MS, durationDays: 90, defaultDailyLimit: 0, defaultMinuteLimit: 300 },
  "6m": { id: "6m", label: "6 Months (Unlimited)", durationMs: 180 * DAY_MS, durationDays: 180, defaultDailyLimit: 0, defaultMinuteLimit: 400 },
  "1y": { id: "1y", label: "1 Year (Unlimited)", durationMs: 365 * DAY_MS, durationDays: 365, defaultDailyLimit: 0, defaultMinuteLimit: 500 },
  lifetime: { id: "lifetime", label: "Lifetime (Unlimited)", durationMs: null, durationDays: null, defaultDailyLimit: 0, defaultMinuteLimit: 600 }
};
var MAX_KEYS_STORED = 2e3;
var UPSTASH_KEY = "cinepulse:api_registry_v1";
var ZeroBloatApiKeyStore = class {
  constructor(baseDir) {
    this.keys = /* @__PURE__ */ new Map();
    // id -> record
    this.hashIndex = /* @__PURE__ */ new Map();
    // keyHash -> id
    this.adminCredential = null;
    this.dirty = false;
    this.loaded = false;
    this.lastCloudSyncAt = 0;
    this.cloudRefreshPromise = null;
    // Ephemeral in-memory rate-limit counters (never written to DB -> 0 DB pressure!)
    this.minuteBuckets = /* @__PURE__ */ new Map();
    this.dailyBuckets = /* @__PURE__ */ new Map();
    const resolvedBase = process.env.VERCEL ? "/tmp/cinepulse-data" : baseDir;
    this.dataDir = path.resolve(resolvedBase, ".data");
    this.filePath = path.resolve(this.dataDir, "api-keys.json");
    if (!this.filePath.startsWith(this.dataDir + path.sep)) {
      throw new Error("Invalid data directory path");
    }
    const envSecret = (process.env.SESSION_SECRET || process.env.ADMIN_API_SECRET || "").trim();
    this.sessionSecret = envSecret ? crypto.createHash("sha256").update(envSecret).digest() : crypto.randomBytes(32);
    if (!process.env.VERCEL) {
      setInterval(() => {
        if (this.dirty) {
          void this.persistNow().catch(() => {
          });
        }
        this.pruneEphemeralBuckets();
      }, 6e4).unref();
    }
  }
  getUpstashConfig() {
    const url = (process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
    const token = (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
    if (!url || !token || !url.startsWith("https://")) return null;
    return { url, token };
  }
  getStorageBackendLabel() {
    return this.getUpstashConfig() ? "Upstash Redis REST (Free Cloud \xB7 Lazy Sync)" : "Local JSON (.data/api-keys.json \xB7 Zero-Bloat)";
  }
  async init() {
    if (this.loaded) return;
    this.loaded = true;
    const upstash = this.getUpstashConfig();
    if (upstash) {
      try {
        const res = await fetch(`${upstash.url}/get/${encodeURIComponent(UPSTASH_KEY)}`, {
          headers: { Authorization: `Bearer ${upstash.token}` },
          signal: AbortSignal.timeout(5e3)
        });
        if (res.ok) {
          const json = await res.json();
          if (typeof json.result === "string" && json.result.startsWith("{")) {
            this.hydrate(JSON.parse(json.result));
            this.lastCloudSyncAt = Date.now();
            return;
          }
        }
      } catch (err) {
        console.warn("Upstash read skipped, falling back to local file:", err?.message);
      }
    }
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf8");
        if (raw.trim().startsWith("{")) {
          this.hydrate(JSON.parse(raw));
        }
      }
    } catch (err) {
      console.warn("Local API key file init warning:", err?.message);
    }
  }
  async refreshFromCloudIfStale(force = false, maxAgeMs = 15e3) {
    const upstash = this.getUpstashConfig();
    if (!upstash) return;
    const now = Date.now();
    if (!force && now - this.lastCloudSyncAt < maxAgeMs) return;
    if (this.cloudRefreshPromise) return this.cloudRefreshPromise;
    this.cloudRefreshPromise = (async () => {
      try {
        const res = await fetch(`${upstash.url}/get/${encodeURIComponent(UPSTASH_KEY)}`, {
          headers: { Authorization: `Bearer ${upstash.token}` },
          signal: AbortSignal.timeout(3500)
        });
        if (res.ok) {
          const json = await res.json();
          if (typeof json.result === "string" && json.result.startsWith("{")) {
            this.hydrate(JSON.parse(json.result));
          }
          this.lastCloudSyncAt = Date.now();
        }
      } catch {
      } finally {
        this.cloudRefreshPromise = null;
      }
    })();
    return this.cloudRefreshPromise;
  }
  hydrate(reg) {
    this.keys.clear();
    this.hashIndex.clear();
    this.adminCredential = reg.adminCredential || null;
    for (const k of Array.isArray(reg.keys) ? reg.keys.slice(0, MAX_KEYS_STORED) : []) {
      if (k && typeof k.id === "string" && typeof k.keyHash === "string") {
        this.keys.set(k.id, k);
        this.hashIndex.set(k.keyHash, k.id);
      }
    }
  }
  buildSnapshot() {
    return {
      version: 1,
      updatedAt: Date.now(),
      adminCredential: this.adminCredential,
      keys: Array.from(this.keys.values()).slice(0, MAX_KEYS_STORED)
    };
  }
  async persistNow() {
    this.dirty = false;
    this.lastCloudSyncAt = Date.now();
    const payload = JSON.stringify(this.buildSnapshot());
    const upstash = this.getUpstashConfig();
    if (upstash) {
      try {
        await fetch(`${upstash.url}/set/${encodeURIComponent(UPSTASH_KEY)}`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${upstash.token}`,
            "Content-Type": "text/plain; charset=utf-8"
          },
          body: payload,
          signal: AbortSignal.timeout(5e3)
        });
      } catch (err) {
        console.warn("Upstash persist failed:", err?.message);
      }
    }
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, payload, "utf8");
      fs.renameSync(tmpPath, this.filePath);
    } catch {
    }
  }
  pruneEphemeralBuckets() {
    const nowMin = Math.floor(Date.now() / 6e4);
    for (const [k, v] of this.minuteBuckets) {
      if (v.window < nowMin - 1) this.minuteBuckets.delete(k);
    }
    const today = this.todayUtc();
    for (const [k, v] of this.dailyBuckets) {
      if (v.day !== today) this.dailyBuckets.delete(k);
    }
  }
  todayUtc() {
    return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  }
  hashKey(rawKey) {
    return crypto.createHash("sha256").update(rawKey.trim()).digest("hex");
  }
  // ---- Admin Auth (Env override -> first-run scrypt claim -> HMAC Bearer Token) ----
  isAdminSetupRequired() {
    const envSecret = (process.env.ADMIN_API_SECRET || "").trim();
    if (envSecret.length > 0) return false;
    return this.adminCredential === null;
  }
  async claimFirstRunAdminPassword(password) {
    const envSecret = (process.env.ADMIN_API_SECRET || "").trim();
    if (envSecret.length > 0) {
      return { ok: false, error: "Admin password is already configured via ADMIN_API_SECRET." };
    }
    if (this.adminCredential !== null) {
      return { ok: false, error: "Admin password has already been claimed." };
    }
    const clean = password.trim();
    if (clean.length < 8) {
      return { ok: false, error: "Password must be at least 8 characters long." };
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(clean, salt, 64).toString("hex");
    this.adminCredential = { salt, hash: derived, claimedAt: Date.now() };
    await this.persistNow();
    return { ok: true };
  }
  verifyAdminPassword(candidate) {
    const clean = (candidate || "").trim();
    if (!clean) return false;
    const envSecret = (process.env.ADMIN_API_SECRET || "").trim();
    if (envSecret.length > 0) {
      const a = crypto.createHash("sha256").update(clean).digest();
      const b = crypto.createHash("sha256").update(envSecret).digest();
      return crypto.timingSafeEqual(a, b);
    }
    if (!this.adminCredential) return false;
    const derived = crypto.scryptSync(clean, this.adminCredential.salt, 64);
    const stored = Buffer.from(this.adminCredential.hash, "hex");
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }
  issueAdminSessionToken() {
    const expiresAt = Date.now() + 12 * 60 * 6e4;
    const payload = Buffer.from(JSON.stringify({ role: "admin", exp: expiresAt })).toString("base64url");
    const sig = crypto.createHmac("sha256", this.sessionSecret).update(payload).digest("base64url");
    return { token: `${payload}.${sig}`, expiresAt };
  }
  verifyAdminSessionToken(token) {
    const parts = (token || "").trim().split(".");
    if (parts.length !== 2) return false;
    const [payload, sig] = parts;
    const expected = crypto.createHmac("sha256", this.sessionSecret).update(payload).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    try {
      const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      return data.role === "admin" && typeof data.exp === "number" && data.exp > Date.now();
    } catch {
      return false;
    }
  }
  // ---- API Key CRUD ----
  normalizePlan(raw) {
    const low = (raw || "").trim().toLowerCase();
    const map = {
      "1h": "trial1h",
      "1hr": "trial1h",
      "1hour": "trial1h",
      trial1h: "trial1h",
      demo: "trial1h",
      "6h": "trial6h",
      "6hr": "trial6h",
      trial6h: "trial6h",
      "12h": "trial12h",
      "12hr": "trial12h",
      trial12h: "trial12h",
      "24h": "trial24h",
      "24hr": "trial24h",
      "1d": "trial24h",
      trial24h: "trial24h",
      trial1d: "trial24h",
      trial: "trial24h",
      trial3d: "trial3d",
      "3d": "trial3d",
      trial7d: "trial7d",
      "7d": "trial7d",
      "15d": "15d",
      "2w": "15d",
      "1m": "1m",
      "30d": "1m",
      month: "1m",
      "2m": "2m",
      "60d": "2m",
      "3m": "3m",
      "90d": "3m",
      "6m": "6m",
      "180d": "6m",
      "1y": "1y",
      "365d": "1y",
      year: "1y",
      lifetime: "lifetime",
      life: "lifetime",
      forever: "lifetime"
    };
    return map[low] || null;
  }
  async createKey(input) {
    if (this.keys.size >= MAX_KEYS_STORED) {
      throw new Error(`Maximum key limit (${MAX_KEYS_STORED}) reached. Delete unused keys first.`);
    }
    const planDef = SUBSCRIPTION_PLANS[input.plan];
    const secretHex = crypto.randomBytes(20).toString("hex");
    const rawKey = `cp_live_${secretHex}`;
    const now = Date.now();
    const expiresAt = planDef.durationMs ? now + planDef.durationMs : null;
    const id = crypto.randomBytes(6).toString("hex");
    const record = {
      id,
      prefix: rawKey.slice(0, 16),
      keyHash: this.hashKey(rawKey),
      label: (input.label || "Client Key").trim().slice(0, 60),
      plan: input.plan,
      status: "active",
      createdAt: now,
      expiresAt,
      allowedDomains: (input.allowedDomains || []).map((d) => d.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "")).filter(Boolean).slice(0, 10),
      allowedPackages: (input.allowedPackages || []).map((p) => p.trim().toLowerCase()).filter(Boolean).slice(0, 10),
      dailyLimit: input.dailyLimit === 0 ? 0 : typeof input.dailyLimit === "number" && Number.isFinite(input.dailyLimit) && input.dailyLimit > 0 ? Math.max(50, Math.min(1e7, Math.round(input.dailyLimit))) : planDef.defaultDailyLimit,
      minuteLimit: input.minuteLimit === 0 ? 0 : typeof input.minuteLimit === "number" && Number.isFinite(input.minuteLimit) && input.minuteLimit > 0 ? Math.max(10, Math.min(1e4, Math.round(input.minuteLimit))) : planDef.defaultMinuteLimit,
      totalHits: 0,
      lastUsedAt: null
    };
    this.keys.set(record.id, record);
    this.hashIndex.set(record.keyHash, record.id);
    await this.persistNow();
    return { rawKey, record };
  }
  findByIdOrPrefix(identifier) {
    const clean = (identifier || "").trim();
    if (!clean) return null;
    const direct = this.keys.get(clean);
    if (direct) return direct;
    const byHash = this.hashIndex.get(this.hashKey(clean));
    if (byHash) return this.keys.get(byHash) || null;
    for (const rec of this.keys.values()) {
      if (rec.prefix.toLowerCase() === clean.toLowerCase() || rec.prefix.toLowerCase().startsWith(clean.toLowerCase())) {
        return rec;
      }
    }
    return null;
  }
  async renewKey(identifier, plan) {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return null;
    const planDef = SUBSCRIPTION_PLANS[plan];
    const baseTime = rec.expiresAt && rec.expiresAt > Date.now() ? rec.expiresAt : Date.now();
    rec.plan = plan;
    rec.status = "active";
    rec.expiresAt = planDef.durationMs ? baseTime + planDef.durationMs : null;
    if (planDef.defaultDailyLimit === 0 || rec.dailyLimit === 0) {
      rec.dailyLimit = 0;
    } else {
      rec.dailyLimit = Math.max(rec.dailyLimit, planDef.defaultDailyLimit);
    }
    if (planDef.defaultMinuteLimit === 0 || rec.minuteLimit === 0) {
      rec.minuteLimit = 0;
    } else {
      rec.minuteLimit = Math.max(rec.minuteLimit, planDef.defaultMinuteLimit);
    }
    await this.persistNow();
    return rec;
  }
  async setKeyStatus(identifier, status) {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return null;
    rec.status = status;
    await this.persistNow();
    return rec;
  }
  async rotateKey(identifier) {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return null;
    this.hashIndex.delete(rec.keyHash);
    const secretHex = crypto.randomBytes(20).toString("hex");
    const rawKey = `cp_live_${secretHex}`;
    rec.prefix = rawKey.slice(0, 16);
    rec.keyHash = this.hashKey(rawKey);
    rec.status = "active";
    this.hashIndex.set(rec.keyHash, rec.id);
    await this.persistNow();
    return { rawKey, record: rec };
  }
  async updateKeyQuota(identifier, dailyLimit, minuteLimit) {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return null;
    rec.dailyLimit = dailyLimit <= 0 ? 0 : Math.max(50, Math.min(1e7, Math.round(dailyLimit)));
    if (typeof minuteLimit === "number" && Number.isFinite(minuteLimit)) {
      rec.minuteLimit = minuteLimit <= 0 ? 0 : Math.max(10, Math.min(1e4, Math.round(minuteLimit)));
    }
    await this.persistNow();
    return rec;
  }
  resetDailyQuota(identifier) {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return null;
    this.dailyBuckets.delete(rec.id);
    this.minuteBuckets.delete(rec.id);
    return rec;
  }
  async purgeExpiredKeys() {
    const now = Date.now();
    let removed = 0;
    for (const [id, rec] of this.keys.entries()) {
      if (rec.expiresAt !== null && rec.expiresAt <= now) {
        this.keys.delete(id);
        this.hashIndex.delete(rec.keyHash);
        this.dailyBuckets.delete(id);
        this.minuteBuckets.delete(id);
        removed += 1;
      }
    }
    if (removed > 0) {
      await this.persistNow();
    }
    return removed;
  }
  listExpiringSoon(withinHours = 24) {
    const now = Date.now();
    const horizon = now + Math.max(1, withinHours) * HOUR_MS;
    return this.listKeys().filter((k) => k.status === "active" && k.expiresAt !== null && k.expiresAt > now && k.expiresAt <= horizon).sort((a, b) => (a.expiresAt || 0) - (b.expiresAt || 0));
  }
  isValidKeyQuick(rawKey, originOrRefererHost, appPackage) {
    const clean = (rawKey || "").trim();
    if (!clean) return false;
    const id = this.hashIndex.get(this.hashKey(clean));
    if (!id) return false;
    const rec = this.keys.get(id);
    if (!rec || rec.status !== "active") return false;
    if (rec.expiresAt !== null && rec.expiresAt <= Date.now()) return false;
    if (rec.allowedDomains.length > 0 && originOrRefererHost) {
      const host = originOrRefererHost.toLowerCase();
      if (!rec.allowedDomains.some((d) => host === d || host.endsWith(`.${d}`))) {
        return false;
      }
    }
    if (rec.allowedPackages.length > 0) {
      const pkg = (appPackage || "").trim().toLowerCase();
      if (!pkg || !rec.allowedPackages.includes(pkg)) return false;
    }
    return true;
  }
  async deleteKey(identifier) {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return false;
    this.keys.delete(rec.id);
    this.hashIndex.delete(rec.keyHash);
    await this.persistNow();
    return true;
  }
  listKeys() {
    const today = this.todayUtc();
    const now = Date.now();
    return Array.from(this.keys.values()).sort((a, b) => b.createdAt - a.createdAt).map(({ keyHash: _omit, ...rest }) => {
      const db = this.dailyBuckets.get(rest.id);
      const todayHits = db && db.day === today ? db.count : 0;
      const isExpired = rest.expiresAt !== null && rest.expiresAt <= now;
      return { ...rest, todayHits, isExpired };
    });
  }
  getStats() {
    const now = Date.now();
    const all = Array.from(this.keys.values());
    const active = all.filter((k) => k.status === "active" && (k.expiresAt === null || k.expiresAt > now)).length;
    const expired = all.filter((k) => k.expiresAt !== null && k.expiresAt <= now).length;
    const pausedOrRevoked = all.filter((k) => k.status !== "active").length;
    const totalHits = all.reduce((acc, k) => acc + k.totalHits, 0);
    const approxBytes = Buffer.byteLength(JSON.stringify(this.buildSnapshot()), "utf8");
    return {
      totalKeys: all.length,
      activeKeys: active,
      expiredKeys: expired,
      pausedOrRevokedKeys: pausedOrRevoked,
      totalHits,
      storageBytes: approxBytes,
      storageBackend: this.getStorageBackendLabel()
    };
  }
  // ---- Fast O(1) Request Gate for /api/v1/* ----
  validateRequestKey(rawKey, originOrRefererHost, appPackage) {
    const clean = (rawKey || "").trim();
    if (!clean) {
      return { ok: false, status: 401, error: "Missing API key. Send x-api-key header or ?api_key= parameter." };
    }
    const id = this.hashIndex.get(this.hashKey(clean));
    if (!id) {
      return { ok: false, status: 403, error: "Invalid API key." };
    }
    const rec = this.keys.get(id);
    if (!rec) {
      return { ok: false, status: 403, error: "Invalid API key." };
    }
    if (rec.status !== "active") {
      return { ok: false, status: 403, error: `API key is ${rec.status}. Contact admin.` };
    }
    const now = Date.now();
    if (rec.expiresAt !== null && rec.expiresAt <= now) {
      return { ok: false, status: 403, error: "API key has expired. Please renew your plan." };
    }
    if (rec.allowedDomains.length > 0 && originOrRefererHost) {
      const host = originOrRefererHost.toLowerCase();
      const matched = rec.allowedDomains.some((d) => host === d || host.endsWith(`.${d}`));
      if (!matched) {
        return { ok: false, status: 403, error: `Domain "${host}" is not authorized for this API key.` };
      }
    }
    if (rec.allowedPackages.length > 0) {
      const pkg = (appPackage || "").trim().toLowerCase();
      if (!pkg || !rec.allowedPackages.includes(pkg)) {
        return { ok: false, status: 403, error: "App package is not authorized for this API key (send X-App-Package header)." };
      }
    }
    const nowMin = Math.floor(now / 6e4);
    const mb = this.minuteBuckets.get(rec.id);
    if (!mb || mb.window !== nowMin) {
      this.minuteBuckets.set(rec.id, { window: nowMin, count: 1 });
    } else {
      if (rec.minuteLimit > 0 && mb.count >= rec.minuteLimit) {
        return { ok: false, status: 429, error: `Rate limit exceeded (${rec.minuteLimit}/min). Slow down briefly.` };
      }
      mb.count += 1;
    }
    const today = this.todayUtc();
    const db = this.dailyBuckets.get(rec.id);
    let todayCount = 1;
    if (!db || db.day !== today) {
      this.dailyBuckets.set(rec.id, { day: today, count: 1 });
    } else {
      if (rec.dailyLimit > 0 && db.count >= rec.dailyLimit) {
        return { ok: false, status: 429, error: `Daily quota exceeded (${rec.dailyLimit}/day).` };
      }
      db.count += 1;
      todayCount = db.count;
    }
    rec.totalHits += 1;
    rec.lastUsedAt = now;
    this.dirty = true;
    return {
      ok: true,
      record: rec,
      remainingDaily: rec.dailyLimit === 0 ? null : Math.max(0, rec.dailyLimit - todayCount)
    };
  }
};

// server/unifiedApiV1.ts
import crypto3 from "crypto";

// server/adminDashboardHtml.ts
function renderAdminPortalHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CinePulse API Key Admin</title>
  <style>
    :root {
      --bg: #0b0e14;
      --card: #131823;
      --card2: #19202e;
      --border: rgba(255,255,255,0.08);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #00e68a;
      --danger: #ef4444;
      --warn: #f59e0b;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; font-family: system-ui, -apple-system, sans-serif;
      background: var(--bg); color: var(--text); line-height: 1.5;
    }
    .wrap { max-width: 1080px; margin: 0 auto; padding: 20px 16px 64px; }
    h1, h2, h3 { margin: 0 0 10px; }
    .card {
      background: var(--card); border: 1px solid var(--border);
      border-radius: 14px; padding: 18px; margin-bottom: 16px;
    }
    .grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
    .stat { background: var(--card2); border-radius: 10px; padding: 12px; border: 1px solid var(--border); }
    .stat .val { font-size: 22px; font-weight: 800; color: var(--accent); }
    .stat .lbl { font-size: 12px; color: var(--muted); }
    label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 4px; }
    input, select {
      width: 100%; padding: 10px 12px; border-radius: 9px; border: 1px solid var(--border);
      background: #0d111a; color: var(--text); font-size: 14px;
    }
    button {
      padding: 10px 16px; border-radius: 9px; border: none; font-weight: 700; cursor: pointer;
      background: var(--accent); color: #04130c; font-size: 13px;
    }
    button.sec { background: #263146; color: var(--text); }
    button.danger { background: rgba(239,68,68,0.18); color: #fca5a5; border: 1px solid rgba(239,68,68,0.35); }
    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: end; }
    .pill {
      display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700;
      background: rgba(0,230,138,0.15); color: var(--accent);
    }
    .pill.warn { background: rgba(245,158,11,0.18); color: var(--warn); }
    .pill.bad { background: rgba(239,68,68,0.18); color: #fca5a5; }
    .key-item {
      background: var(--card2); border: 1px solid var(--border); border-radius: 10px;
      padding: 12px; margin-bottom: 10px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px;
    }
    pre {
      background: #080b10; border: 1px solid var(--border); border-radius: 10px;
      padding: 12px; overflow-x: auto; font-size: 12px; color: #cbd5e1; white-space: pre-wrap;
    }
    .hidden { display: none; }
    .err { color: #fca5a5; font-size: 13px; margin-top: 8px; }
    .okbox {
      background: rgba(0,230,138,0.1); border: 1px solid rgba(0,230,138,0.35);
      border-radius: 10px; padding: 12px; margin-top: 12px;
    }
  </style>
</head>
<body>
<div class="wrap">
  <div class="row" style="justify-content:space-between; align-items:center; margin-bottom:16px;">
    <div>
      <h1>CinePulse Unified API Admin</h1>
      <div style="color:var(--muted); font-size:13px;">MovieBox (19 APIs) + MovieLinkBD \xB7 Website &amp; Android APK Key Manager</div>
    </div>
    <button id="logoutBtn" class="sec hidden">Sign Out</button>
  </div>

  <div id="authCard" class="card" style="max-width:460px; margin:40px auto;">
    <h2 id="authTitle">Admin Login</h2>
    <p id="authSubtitle" style="color:var(--muted); font-size:13px; margin-top:0;"></p>
    <label for="pwInput">Admin Password</label>
    <input id="pwInput" type="password" placeholder="Enter password (min 8 chars for setup)" autocomplete="current-password" />
    <div style="margin-top:12px;">
      <button id="authSubmitBtn" style="width:100%;">Continue</button>
    </div>
    <div id="authErr" class="err"></div>
  </div>

  <div id="dash" class="hidden">
    <div class="grid" id="statsGrid" style="margin-bottom:16px;"></div>

    <div class="card">
      <h2>Create Client API Key (Website / Android APK)</h2>
      <div class="grid">
        <div>
          <label>Client Name</label>
          <input id="kLabel" placeholder="e.g. Rahim Movie Site / App" />
        </div>
        <div>
          <label>Subscription Plan</label>
          <select id="kPlan">
            <option value="trial1h">1-Hour Demo (300/day \xB7 60/min)</option>
            <option value="trial6h">6-Hour Trial (600/day \xB7 60/min)</option>
            <option value="trial12h">12-Hour Trial (1,000/day \xB7 60/min)</option>
            <option value="trial24h">24-Hour Trial (2,000/day \xB7 60/min)</option>
            <option value="trial3d">3-Day Trial (3,000/day \xB7 80/min)</option>
            <option value="trial7d">7-Day Trial (5,000/day \xB7 100/min)</option>
            <option value="15d">15 Days (Unlimited \xB7 120/min)</option>
            <option value="1m" selected>1 Month (Unlimited \xB7 180/min)</option>
            <option value="2m">2 Months (Unlimited \xB7 240/min)</option>
            <option value="3m">3 Months (Unlimited \xB7 300/min)</option>
            <option value="6m">6 Months (Unlimited \xB7 400/min)</option>
            <option value="1y">1 Year (Unlimited \xB7 500/min)</option>
            <option value="lifetime">Lifetime (Unlimited \xB7 600/min)</option>
          </select>
        </div>
        <div>
          <label>Custom Daily Quota (0 = Unlimited)</label>
          <input id="kDailyLimit" type="number" min="0" placeholder="Blank = Default, 0 = Unlimited" />
        </div>
        <div>
          <label>Rate Limit req/min (0 = Unlimited)</label>
          <input id="kMinuteLimit" type="number" min="0" placeholder="Blank = Default (e.g. 180)" />
        </div>
        <div>
          <label>Website Domain Lock (optional)</label>
          <input id="kDomains" placeholder="example.com (blank = any)" />
        </div>
        <div>
          <label>Android Package Lock (optional)</label>
          <input id="kPackages" placeholder="com.client.app (blank = any)" />
        </div>
      </div>
      <div style="margin-top:12px; display:flex; flex-wrap:wrap; gap:8px;">
        <button id="createKeyBtn">Generate API Key</button>
        <button id="quick1hBtn" class="sec">Instant 1h Demo</button>
        <button id="quick24hBtn" class="sec">Instant 24h Trial</button>
        <button id="cleanExpBtn" class="danger">Clean Expired Keys</button>
        <button id="healthBtn" class="sec">Check Mirrors &amp; Bot</button>
        <button id="syncTgBtn" class="sec">Sync Telegram Bot</button>
      </div>
      <div id="newKeyBox" class="okbox hidden"></div>
      <div id="healthBox" class="okbox hidden"></div>
    </div>

    <div class="card">
      <h2>Active &amp; Issued API Keys</h2>
      <div id="keysList"></div>
    </div>

    <div class="card">
      <h3>Quick Integration Snippets (Zero Video Load on Your Server)</h3>
      <pre id="snippetBox"></pre>
    </div>
  </div>
</div>

<script>
(function() {
  let adminToken = '';
  let setupRequired = false;

  const $ = (id) => document.getElementById(id);

  async function api(path, opts) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, (opts && opts.headers) || {});
    if (adminToken) headers.Authorization = 'Bearer ' + adminToken;
    const res = await fetch(path, Object.assign({}, opts, { headers }));
    const data = await res.json().catch(() => ({ ok: false, error: 'Invalid response' }));
    return { status: res.status, data };
  }

  function renderSnippets(sampleKey) {
    const origin = window.location.origin;
    const k = sampleKey || 'YOUR_CLIENT_API_KEY';
    $('snippetBox').textContent =
      '=== BASE URL, TESTER & AUTH ===\\n' +
      'Base URL:      ' + origin + '\\n' +
      'Tester Portal: ' + origin + '/tester\\n' +
      'Header:        x-api-key: ' + k + '\\n' +
      'Or Query:      ?apiKey=' + k + '  (or ?api_key=' + k + ')\\n' +
      'Browser Test:  ' + origin + '/api/v1/home?source=all&apiKey=' + k + '\\n\\n' +
      '=== ALL 25 LIVE ENDPOINTS (MovieBox + MovieLinkBD) ===\\n' +
      '1.  GET ' + origin + '/api/v1/home?source=all&lang=en\\n' +
      '2.  GET ' + origin + '/api/v1/reels?type=all&page=1&perPage=20\\n' +
      '3.  GET ' + origin + '/api/v1/categories\\n' +
      '4.  GET ' + origin + '/api/v1/catalog?category=/ott/chorki&page=1&source=all\\n' +
      '5.  GET ' + origin + '/api/v1/search?q=Inception&page=1&source=all\\n' +
      '6.  GET ' + origin + '/api/v1/suggest?q=aven&source=all\\n' +
      '7.  GET ' + origin + '/api/v1/updates-24h?source=all\\n' +
      '8.  GET ' + origin + '/api/v1/details?title=Squid+Game  (or ?id={id}&slug={slug} / ?path=/movie/...)\\n' +
      '9.  GET ' + origin + '/api/v1/stream?title=Squid+Game&se=1&ep=1  (or ?subjectId={id}&detailPath={slug})\\n' +
      '10. GET ' + origin + '/api/v1/captions?subjectId={id}&streamId={streamId}\\n' +
      '11. GET ' + origin + '/api/v1/related?subjectId={id}&page=1\\n' +
      '12. GET ' + origin + '/api/v1/comments?subjectId={id}&page=0\\n' +
      '13. GET ' + origin + '/api/v1/staff?staffId={id}&page=1\\n' +
      '14. GET ' + origin + '/api/v1/trending?page=1&perPage=28\\n' +
      '15. GET ' + origin + '/api/v1/ranking?list=top&source=all&page=1\\n' +
      '16. GET ' + origin + '/api/v1/hot-search\\n' +
      '17. GET ' + origin + '/api/v1/filter?source=all&cat=movies&genre=action&year=2025&page=1\\n' +
      '18. GET ' + origin + '/api/v1/filter-options\\n' +
      '19. GET ' + origin + '/api/v1/platform?platform=chorki&source=all&page=1\\n' +
      '20. GET ' + origin + '/api/v1/upcoming?page=1\\n' +
      '21. GET ' + origin + '/api/v1/sports/matches\\n' +
      '22. GET ' + origin + '/api/v1/sports/leagues\\n' +
      '23. GET ' + origin + '/api/v1/bottom-tabs\\n' +
      '24. GET ' + origin + '/api/v1/app-info\\n' +
      '25. GET ' + origin + '/api/v1/status\\n\\n' +
      '=== 1) WEBSITE (JavaScript fetch) ===\\n' +
      'const home = await fetch("' + origin + '/api/v1/home?source=all", {\\n' +
      '  headers: { "x-api-key": "' + k + '" }\\n' +
      '}).then(r => r.json());\\n' +
      '// home.moviebox     -> MovieBox Slideshow & Shelves\\n' +
      '// home.movielinkbd  -> MovieLinkBD Latest Section\\n\\n' +
      '=== 2) ANDROID APK (Kotlin / OkHttp \u2014 Direct CDN MP4, 0% Server Load) ===\\n' +
      'val req = Request.Builder()\\n' +
      '  .url("' + origin + '/api/v1/stream?subjectId=2190807691784770592&detailPath=lucifer-UQASHYbVPB2&se=1&ep=1")\\n' +
      '  .header("x-api-key", "' + k + '")\\n' +
      '  .header("X-App-Package", BuildConfig.APPLICATION_ID)\\n' +
      '  .build()';
  }

  async function initStatus() {
    const { data } = await api('/api/admin/status');
    setupRequired = Boolean(data.setupRequired);
    $('authTitle').textContent = setupRequired ? 'First-Run Admin Setup' : 'Admin Login';
    $('authSubtitle').textContent = setupRequired
      ? 'No ADMIN_API_SECRET env variable is set yet. Create your first admin password now (stored securely with scrypt).'
      : 'Enter your admin password to manage Trial, Monthly, and Lifetime client API keys.';
    renderSnippets();
  }

  $('authSubmitBtn').addEventListener('click', async () => {
    $('authErr').textContent = '';
    const password = $('pwInput').value;
    const endpoint = setupRequired ? '/api/admin/setup' : '/api/admin/login';
    const { data } = await api(endpoint, { method: 'POST', body: JSON.stringify({ password }) });
    if (!data.ok) {
      $('authErr').textContent = data.error || 'Authentication failed';
      return;
    }
    adminToken = data.token;
    $('pwInput').value = '';
    $('authCard').classList.add('hidden');
    $('dash').classList.remove('hidden');
    $('logoutBtn').classList.remove('hidden');
    await loadKeys();
  });

  $('logoutBtn').addEventListener('click', () => {
    adminToken = '';
    $('dash').classList.add('hidden');
    $('logoutBtn').classList.add('hidden');
    $('authCard').classList.remove('hidden');
    initStatus();
  });

  async function loadKeys() {
    const { status, data } = await api('/api/admin/keys');
    if (status === 401) {
      $('logoutBtn').click();
      return;
    }
    if (!data.ok) return;

    const statsGrid = $('statsGrid');
    statsGrid.textContent = '';
    const cards = [
      ['Active Keys', String(data.stats.activeKeys) + ' / ' + String(data.stats.totalKeys)],
      ['Total API Hits', Number(data.stats.totalHits || 0).toLocaleString()],
      ['DB Storage Used', (Number(data.stats.storageBytes || 0) / 1024).toFixed(2) + ' KB'],
      ['RAM Cache Entries', String(data.cacheEntries || 0)],
      ['Active MLBD Mirror', String(data.mlbdActiveMirror || '').replace('https://', '')],
    ];
    for (const [lbl, val] of cards) {
      const box = document.createElement('div');
      box.className = 'stat';
      const vEl = document.createElement('div');
      vEl.className = 'val';
      vEl.textContent = val;
      const lEl = document.createElement('div');
      lEl.className = 'lbl';
      lEl.textContent = lbl;
      box.appendChild(vEl);
      box.appendChild(lEl);
      statsGrid.appendChild(box);
    }

    const listEl = $('keysList');
    listEl.textContent = '';
    if (!data.keys || data.keys.length === 0) {
      const empty = document.createElement('div');
      empty.style.color = 'var(--muted)';
      empty.textContent = 'No API keys issued yet. Create a Trial, Monthly, or Lifetime key above.';
      listEl.appendChild(empty);
      return;
    }

    for (const k of data.keys) {
      const row = document.createElement('div');
      row.className = 'key-item';

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.style.fontWeight = '700';
      title.textContent = k.label + ' (' + k.prefix + '...) ';
      const badge = document.createElement('span');
      badge.className = 'pill ' + (k.status !== 'active' ? 'bad' : k.isExpired ? 'warn' : '');
      badge.textContent = k.status !== 'active' ? k.status.toUpperCase() : k.isExpired ? 'EXPIRED' : k.plan.toUpperCase();
      title.appendChild(badge);
      info.appendChild(title);

      const meta = document.createElement('div');
      meta.style.fontSize = '12px';
      meta.style.color = 'var(--muted)';
      const expText = !k.expiresAt
        ? 'Lifetime'
        : (() => {
            const diffMs = k.expiresAt - Date.now();
            if (diffMs <= 0) return 'EXPIRED';
            const mins = Math.ceil(diffMs / 60000);
            if (mins < 60) return mins + 'm left';
            const hrs = Math.floor(mins / 60);
            if (hrs < 48) return hrs + 'h ' + (mins % 60) + 'm left';
            return new Date(k.expiresAt).toISOString().slice(0, 10) + ' (' + Math.ceil(diffMs / 86400000) + 'd left)';
          })();
      const locks = []
        .concat((k.allowedDomains || []).map((d) => 'Web:' + d))
        .concat((k.allowedPackages || []).map((p) => 'APK:' + p))
        .join(', ');
      const dailyStr = k.dailyLimit === 0 ? 'Unlimited' : String(k.dailyLimit);
      const minStr = k.minuteLimit === 0 ? 'Unlimited' : String(k.minuteLimit) + '/min';
      meta.textContent =
        'ID: ' + k.id +
        ' \xB7 Expires: ' + expText +
        ' \xB7 Today: ' + k.todayHits + '/' + dailyStr +
        ' \xB7 Rate: ' + minStr +
        ' \xB7 Total: ' + k.totalHits +
        (locks ? ' \xB7 Locks: ' + locks : '');
      info.appendChild(meta);
      row.appendChild(info);

      const actions = document.createElement('div');
      actions.className = 'row';

      const unlBtn = document.createElement('button');
      unlBtn.className = 'sec';
      unlBtn.textContent = 'Set Unlimited';
      unlBtn.onclick = async () => {
        await api('/api/admin/keys/' + encodeURIComponent(k.id) + '/quota', {
          method: 'POST',
          body: JSON.stringify({ dailyLimit: 0, minuteLimit: Math.max(180, Number(k.minuteLimit || 0)) }),
        });
        loadKeys();
      };

      const resetBtn = document.createElement('button');
      resetBtn.className = 'sec';
      resetBtn.textContent = 'Reset Quota';
      resetBtn.onclick = async () => {
        await api('/api/admin/keys/' + encodeURIComponent(k.id) + '/reset-quota', { method: 'POST' });
        loadKeys();
      };

      const renewBtn = document.createElement('button');
      renewBtn.className = 'sec';
      renewBtn.textContent = '+1M Renew';
      renewBtn.onclick = async () => {
        await api('/api/admin/keys/' + encodeURIComponent(k.id) + '/renew', {
          method: 'POST',
          body: JSON.stringify({ plan: '1m' }),
        });
        loadKeys();
      };

      const toggleBtn = document.createElement('button');
      toggleBtn.className = 'sec';
      toggleBtn.textContent = k.status === 'active' ? 'Pause' : 'Activate';
      toggleBtn.onclick = async () => {
        await api('/api/admin/keys/' + encodeURIComponent(k.id) + '/status', {
          method: 'POST',
          body: JSON.stringify({ status: k.status === 'active' ? 'paused' : 'active' }),
        });
        loadKeys();
      };

      const delBtn = document.createElement('button');
      delBtn.className = 'danger';
      delBtn.textContent = 'Delete';
      delBtn.onclick = async () => {
        await api('/api/admin/keys/' + encodeURIComponent(k.id), { method: 'DELETE' });
        loadKeys();
      };

      actions.appendChild(unlBtn);
      actions.appendChild(resetBtn);
      actions.appendChild(renewBtn);
      actions.appendChild(toggleBtn);
      actions.appendChild(delBtn);
      row.appendChild(actions);
      listEl.appendChild(row);
    }
  }

  async function issueKey(planOverride, labelOverride) {
    const rawDailyStr = ($('kDailyLimit').value || '').trim();
    const rawMinStr = ($('kMinuteLimit').value || '').trim();
    const dailyVal = rawDailyStr !== '' ? parseInt(rawDailyStr, 10) : NaN;
    const minVal = rawMinStr !== '' ? parseInt(rawMinStr, 10) : NaN;
    const { data } = await api('/api/admin/keys', {
      method: 'POST',
      body: JSON.stringify({
        label: labelOverride || $('kLabel').value || 'Client Key',
        plan: planOverride || $('kPlan').value,
        allowedDomains: $('kDomains').value,
        allowedPackages: $('kPackages').value,
        ...(Number.isFinite(dailyVal) && (dailyVal === 0 || dailyVal >= 50) ? { dailyLimit: dailyVal } : {}),
        ...(Number.isFinite(minVal) && (minVal === 0 || minVal >= 10) ? { minuteLimit: minVal } : {}),
      }),
    });
    const box = $('newKeyBox');
    box.classList.remove('hidden');
    box.textContent = '';
    if (!data.ok) {
      box.textContent = 'Error: ' + (data.error || 'Failed');
      return;
    }
    const line1 = document.createElement('div');
    line1.style.fontWeight = '700';
    line1.textContent = 'Key created (' + (data.record && data.record.plan ? data.record.plan.toUpperCase() : '') + ') \u2014 copy now (shown once):';
    const pre = document.createElement('pre');
    pre.textContent = data.apiKey;
    box.appendChild(line1);
    box.appendChild(pre);
    renderSnippets(data.apiKey);
    $('kLabel').value = '';
    $('kDailyLimit').value = '';
    $('kMinuteLimit').value = '';
    await loadKeys();
  }

  $('createKeyBtn').addEventListener('click', () => issueKey());
  $('quick1hBtn').addEventListener('click', () => issueKey('trial1h', $('kLabel').value || 'Demo-1H'));
  $('quick24hBtn').addEventListener('click', () => issueKey('trial24h', $('kLabel').value || 'Trial-24H'));
  $('cleanExpBtn').addEventListener('click', async () => {
    const { data } = await api('/api/admin/keys/purge-expired', { method: 'POST' });
    const box = $('healthBox');
    box.classList.remove('hidden');
    box.textContent = data.ok
      ? 'Cleaned ' + String(data.removed || 0) + ' expired trial key(s).'
      : 'Cleanup failed: ' + (data.error || 'error');
    await loadKeys();
  });

  $('healthBtn').addEventListener('click', async () => {
    const box = $('healthBox');
    box.classList.remove('hidden');
    box.textContent = 'Checking MovieBox, MovieLinkBD & Telegram Bot status...';
    const { data } = await api('/api/admin/health');
    box.textContent = JSON.stringify(data, null, 2);
  });

  $('syncTgBtn').addEventListener('click', async () => {
    const box = $('healthBox');
    box.classList.remove('hidden');
    box.textContent = 'Syncing Telegram Bot webhook...';
    const { data } = await api('/api/admin/telegram/sync', { method: 'POST' });
    box.textContent = JSON.stringify(data, null, 2);
  });

  initStatus();
})();
</script>
</body>
</html>`;
}

// server/clientTesterHtml.ts
function renderClientTesterHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CinePulse API \u2014 Live Client Tester Portal</title>
  <style>
    :root {
      --bg: #0a0d13;
      --surface: #121722;
      --surface2: #181f2e;
      --border: rgba(255,255,255,0.09);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #00e68a;
      --accent-dim: rgba(0,230,138,0.14);
      --blue: #38bdf8;
      --danger: #f87171;
      --warn: #fbbf24;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    .wrap { max-width: 1120px; margin: 0 auto; padding: 20px 16px 64px; }
    .header {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
      gap: 12px; margin-bottom: 18px; padding-bottom: 14px; border-bottom: 1px solid var(--border);
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .logo {
      width: 38px; height: 38px; border-radius: 10px; background: var(--accent);
      color: #04130c; font-weight: 900; font-size: 18px;
      display: flex; align-items: center; justify-content: center;
    }
    h1 { margin: 0; font-size: 20px; letter-spacing: -0.02em; }
    .sub { color: var(--muted); font-size: 13px; }
    .card {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: 14px; padding: 16px; margin-bottom: 16px;
    }
    .card-title { font-size: 14px; font-weight: 700; margin: 0 0 12px; color: #e2e8f0; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .grid { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); }
    label { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); margin-bottom: 5px; font-weight: 600; }
    input, select {
      width: 100%; padding: 10px 12px; border-radius: 9px;
      border: 1px solid var(--border); background: #0c1018; color: var(--text);
      font-size: 13px; outline: none;
    }
    input:focus, select:focus { border-color: var(--accent); }
    .btn-row { display: flex; flex-wrap: wrap; gap: 8px; }
    button {
      padding: 9px 14px; border-radius: 9px; border: 1px solid transparent;
      font-weight: 700; font-size: 12.5px; cursor: pointer;
      background: var(--accent); color: #04130c; transition: opacity 0.15s;
    }
    button:hover { opacity: 0.9; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    button.sec { background: var(--surface2); color: var(--text); border-color: var(--border); }
    button.blue { background: rgba(56,189,248,0.16); color: #7dd3fc; border-color: rgba(56,189,248,0.35); }
    button.red { background: rgba(248,113,113,0.14); color: #fca5a5; border-color: rgba(248,113,113,0.35); }
    .status-bar {
      display: flex; flex-wrap: wrap; gap: 10px; align-items: center;
      margin-top: 10px; padding: 10px 12px; border-radius: 10px;
      background: var(--surface2); border: 1px solid var(--border); font-size: 12.5px;
    }
    .badge {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 3px 9px; border-radius: 6px; font-weight: 700; font-size: 11.5px;
      background: var(--accent-dim); color: var(--accent);
    }
    .badge.err { background: rgba(248,113,113,0.15); color: var(--danger); }
    .badge.blue { background: rgba(56,189,248,0.15); color: var(--blue); }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    pre {
      margin: 0; background: #070a0f; border: 1px solid var(--border);
      border-radius: 10px; padding: 12px; overflow: auto; max-height: 460px;
      font-size: 12px; color: #cbd5e1; white-space: pre-wrap; word-break: break-word;
    }
    .url-bar {
      display: flex; gap: 8px; align-items: center; margin-bottom: 10px; flex-wrap: wrap;
    }
    .url-bar input { flex: 1; min-width: 240px; }
    .video-box {
      margin-top: 12px; background: #000; border-radius: 10px; overflow: hidden;
      border: 1px solid var(--border);
    }
    .video-box video { width: 100%; max-height: 360px; display: block; background: #000; }
    .hidden { display: none; }
    .hint { font-size: 12px; color: var(--muted); margin-top: 6px; }
  </style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div class="brand">
      <div class="logo">CP</div>
      <div>
        <h1>CinePulse Unified API \u2014 Live Client Tester</h1>
        <div class="sub">MovieBox + MovieLinkBD Dual-Source API \xB7 25 Endpoints \xB7 Website &amp; Android APK Ready</div>
      </div>
    </div>
    <span class="badge blue" id="originBadge"></span>
  </div>

  <!-- 1. API Key & Plan Status -->
  <div class="card">
    <div class="card-title">
      <span>1. API Key Authentication</span>
      <span class="sub">Supports Header <code>x-api-key</code>, <code>?api_key=</code> or <code>?apiKey=</code></span>
    </div>
    <div class="url-bar">
      <input id="apiKeyInput" type="text" class="mono" placeholder="Paste your cp_live_... API key here" autocomplete="off" />
      <button id="checkKeyBtn">Verify Key &amp; Quota</button>
    </div>
    <div class="btn-row" style="margin-top: 8px;">
      <button id="demoPlayMbBtn" class="blue">&#9654; Demo Play: MovieBox HD</button>
      <button id="demoPlayMlbdBtn" class="blue">&#9654; Demo Play: MovieLinkBD</button>
      <button id="demoReelsBtn" class="sec">&#9654; Demo Play: Reels</button>
    </div>
    <div class="hint">Tip: Paste your trial API key above and tap any <strong>Demo Play</strong> button to watch live playback immediately.</div>
    <div id="keyStatusBar" class="status-bar hidden"></div>
  </div>

  <!-- Live Video Stream Preview (auto-appears right under Step 1 when Demo Play or /stream returns playable MP4) -->
  <div id="playerCard" class="card hidden">
    <div class="card-title">
      <span>Live Stream Preview (Web + APK Ready)</span>
      <div class="btn-row" id="qualityBtns"></div>
    </div>
    <div class="video-box">
      <video id="previewVideo" controls playsinline preload="metadata"></video>
      <iframe
        id="previewIframe"
        class="hidden"
        sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
        referrerpolicy="no-referrer"
        allowfullscreen
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        style="width:100%;height:360px;border:0;display:block;background:#000;"
      ></iframe>
    </div>
    <div class="hint" id="playerHint"></div>
  </div>

  <!-- 2. Parameters & Quick Endpoint Actions -->
  <div class="card">
    <div class="card-title">
      <span>2. Live Endpoint Explorer (25 Endpoints)</span>
      <span class="sub">Click any button to fetch live JSON immediately</span>
    </div>
    <div class="grid" style="margin-bottom: 12px;">
      <div>
        <label for="sourceSelect">Source Filter</label>
        <select id="sourceSelect">
          <option value="all" selected>All (MovieBox + MovieLinkBD)</option>
          <option value="moviebox">MovieBox Only</option>
          <option value="movielinkbd">MovieLinkBD Only</option>
        </select>
      </div>
      <div>
        <label for="langSelect">Language (?lang=)</label>
        <select id="langSelect">
          <option value="en" selected>English (en)</option>
          <option value="hi">Hindi (hi)</option>
          <option value="bn">Bangla (bn)</option>
          <option value="ar">Arabic (ar)</option>
          <option value="fr">French (fr)</option>
          <option value="id">Indonesian (id)</option>
          <option value="ur">Urdu (ur)</option>
          <option value="fil">Filipino (fil)</option>
        </select>
      </div>
      <div>
        <label for="queryInput">Title / Search Keyword</label>
        <input id="queryInput" type="text" value="Squid Game" placeholder="e.g. Squid Game, Inception, Pushpa" />
      </div>
      <div>
        <label for="seasonInput">Season (se)</label>
        <input id="seasonInput" type="number" min="0" value="1" />
      </div>
      <div>
        <label for="episodeInput">Episode (ep)</label>
        <input id="episodeInput" type="number" min="0" value="1" />
      </div>
      <div>
        <label for="endpointSelect">All 25 Endpoints</label>
        <select id="endpointSelect">
          <option value="/api/v1/home?source={source}&lang={lang}">1. Home (Both Sites)</option>
          <option value="/api/v1/reels?type=all&page=1&perPage=15&lang={lang}">2. Movie Reels &amp; ShortTV Feed</option>
          <option value="/api/v1/categories">3. Categories, 17 OTTs &amp; Collections</option>
          <option value="/api/v1/catalog?category=/&page=1&source={source}">4. Catalog List</option>
          <option value="/api/v1/catalog?category=/ott/chorki&page=1&source=movielinkbd">4b. OTT: Chorki (MovieLinkBD)</option>
          <option value="/api/v1/catalog?category=/adult18plus&page=1&source=movielinkbd">4c. 18+ Adult (MovieLinkBD)</option>
          <option value="/api/v1/catalog?category=/collection/mcu-marvel-cinematic-universe&source=movielinkbd">4d. Collection: Marvel MCU</option>
          <option value="/api/v1/catalog?category=/web/midnight&page=1&source=moviebox">4e. Midnight / Short Drama</option>
          <option value="/api/v1/search?q={q}&page=1&source={source}&lang={lang}">5. Dual-Site Search</option>
          <option value="/api/v1/suggest?q={q}&source={source}&lang={lang}">6. Live Suggest</option>
          <option value="/api/v1/updates-24h?source={source}">7. Last 24h Uploads</option>
          <option value="/api/v1/details?title={q}">8. Details by Title</option>
          <option value="/api/v1/stream?title={q}&se={se}&ep={ep}">9. Direct Stream by Title</option>
          <option value="/api/v1/trending?page=1&perPage=20&lang={lang}">10. Trending Now</option>
          <option value="/api/v1/ranking?list=top&source={source}&page=1&lang={lang}">11. Top Rankings (Both Sites)</option>
          <option value="/api/v1/hot-search?lang={lang}">12. Hot Search Keywords</option>
          <option value="/api/v1/filter?source={source}&channelId=1&cat=movies&genre=action&year=2025&page=1&lang={lang}">13. Dual-Site Filter</option>
          <option value="/api/v1/filter-options?lang={lang}">14. Filter Options (Both Sites)</option>
          <option value="/api/v1/platform?platform=chorki&source=all&page=1">15. OTT Platform Hub (Chorki/Netflix)</option>
          <option value="/api/v1/upcoming?page=1&lang={lang}">16. Upcoming / Coming Soon</option>
          <option value="/api/v1/sports/matches">17. Live Sports Matches</option>
          <option value="/api/v1/sports/leagues">18. Sports Leagues</option>
          <option value="/api/v1/bottom-tabs">19. Bottom Tabs</option>
          <option value="/api/v1/app-info">20. App Info</option>
          <option value="/api/v1/status">21. Key Status &amp; Docs</option>
        </select>
      </div>
    </div>

    <div class="btn-row" style="margin-bottom: 12px;">
      <button data-ep="/api/v1/home?source={source}&lang={lang}">Home (2 Sites)</button>
      <button data-ep="/api/v1/reels?type=all&page=1&perPage=15&lang={lang}" class="blue">Reels Feed (MP4)</button>
      <button data-ep="/api/v1/categories" class="sec">All Categories &amp; OTTs</button>
      <button data-ep="/api/v1/search?q={q}&page=1&source={source}&lang={lang}">Search</button>
      <button data-ep="/api/v1/details?title={q}" class="blue">Details (by Title)</button>
      <button data-ep="/api/v1/stream?title={q}&se={se}&ep={ep}" class="blue">Stream (by Title)</button>
      <button data-ep="/api/v1/platform?platform=chorki&source=movielinkbd" class="sec">Chorki OTT</button>
      <button data-ep="/api/v1/catalog?category=/adult18plus&page=1&source=movielinkbd" class="sec">18+ Adult</button>
      <button data-ep="/api/v1/catalog?category=/language/bangla-dubbed&page=1&source={source}" class="sec">Bangla Dubbed</button>
      <button data-ep="/api/v1/catalog?category=/web/midnight&page=1&source=moviebox" class="sec">Midnight Drama</button>
      <button data-ep="/api/v1/filter?source=movielinkbd&cat=movies&genre=action&lang=bangla" class="sec">MLBD Filter</button>
      <button data-ep="/api/v1/sports/matches" class="sec">Live Sports</button>
      <button id="runSelectedBtn" class="sec">Run Selected</button>
    </div>

    <label for="customPathInput">Request Path (Editable)</label>
    <div class="url-bar">
      <input id="customPathInput" type="text" class="mono" value="/api/v1/home?source=all" />
      <button id="sendCustomBtn">Send Request</button>
      <button id="copyUrlBtn" class="sec">Copy Full URL</button>
      <button id="copyFetchBtn" class="sec">Copy JS Code</button>
    </div>
    <div id="copyFeedback" class="hint"></div>
  </div>

  <!-- 3. Live JSON Response -->
  <div class="card">
    <div class="card-title">
      <span>3. Live JSON Response</span>
      <div class="btn-row" style="align-items:center;">
        <span id="respMeta" class="sub"></span>
        <button id="copyJsonBtn" class="sec">Copy JSON</button>
      </div>
    </div>
    <pre id="jsonOut" class="mono">Paste your API key above and tap any endpoint button to see live MovieBox + MovieLinkBD JSON output.</pre>
  </div>
</div>

<script>
(function() {
  const $ = (id) => document.getElementById(id);
  const origin = window.location.origin;
  $('originBadge').textContent = origin;

  // Auto-fill key if passed via ?apiKey= or ?api_key= (held in memory/input only, never localStorage)
  const params = new URLSearchParams(window.location.search);
  const urlKey = (params.get('apiKey') || params.get('api_key') || '').trim();
  if (urlKey) {
    $('apiKeyInput').value = urlKey;
  }

  let lastJsonText = '';

  function buildPath(template) {
    const src = encodeURIComponent($('sourceSelect').value || 'all');
    const lang = encodeURIComponent($('langSelect').value || 'en');
    const q = encodeURIComponent(($('queryInput').value || 'Squid Game').trim());
    const se = encodeURIComponent($('seasonInput').value || '0');
    const ep = encodeURIComponent($('episodeInput').value || '0');
    return template
      .replace(/\\{source\\}/g, src)
      .replace(/\\{lang\\}/g, lang)
      .replace(/\\{q\\}/g, q)
      .replace(/\\{se\\}/g, se)
      .replace(/\\{ep\\}/g, ep);
  }

  function showCopyMsg(msg) {
    $('copyFeedback').textContent = msg;
    setTimeout(() => {
      if ($('copyFeedback').textContent === msg) $('copyFeedback').textContent = '';
    }, 2500);
  }

  function renderPlayerIfAvailable(data) {
    const card = $('playerCard');
    const video = $('previewVideo');
    const iframe = $('previewIframe');
    const qBox = $('qualityBtns');
    qBox.textContent = '';

    const rawSources = Array.isArray(data && data.sources)
      ? data.sources
      : (data && data.detail && Array.isArray(data.detail.episodes) && data.detail.episodes[0] && Array.isArray(data.detail.episodes[0].sources))
        ? data.detail.episodes[0].sources
        : Array.isArray(data && data.items)
          ? data.items
              .filter((it) => it && typeof it.videoUrl === 'string' && /^https?:\\/\\//i.test(it.videoUrl))
              .map((it) => ({
                url: it.videoUrl,
                name: it.title || 'Reel',
                qualityLabel: (it.title || 'Reel').slice(0, 18),
                type: 'mp4',
              }))
          : [];

    const embeds = Array.isArray(data && data.embeds)
      ? data.embeds.filter((e) => e && typeof e.url === 'string' && /^https?:\\/\\//i.test(e.url))
      : [];
    const browserPlayableVideo = rawSources.filter((s) => s && s.type !== 'embed' && s.type !== 'iframe' && (s.proxyUrl || (s.url && !s.url.includes('hakunaymatata.com'))));
    const apkDirectVideo = rawSources.filter((s) => s && s.type !== 'embed' && s.type !== 'iframe' && s.url);

    if (browserPlayableVideo.length === 0 && embeds.length === 0) {
      card.classList.add('hidden');
      video.removeAttribute('src');
      iframe.classList.add('hidden');
      iframe.removeAttribute('src');
      return;
    }

    card.classList.remove('hidden');

    const loadVideoSource = (srcObj) => {
      const target = srcObj.proxyUrl || srcObj.url || '';
      if (!/^https?:\\/\\//i.test(target)) return;
      iframe.classList.add('hidden');
      iframe.removeAttribute('src');
      video.classList.remove('hidden');
      const muteSec = Number(
        srcObj.muteIntroSeconds ||
        data.muteIntroSeconds ||
        (data.source === 'movielinkbd' ? 7 : 0)
      ) || 0;
      let introUnmuted = false;
      video.ontimeupdate = null;
      if (muteSec > 0) {
        video.muted = true;
        video.ontimeupdate = () => {
          if (video.currentTime < muteSec) {
            if (!video.muted) video.muted = true;
          } else if (!introUnmuted) {
            introUnmuted = true;
            video.muted = false;
          }
        };
      } else {
        video.muted = false;
      }
      video.src = target;
      video.play().catch(() => {});
      const isEdge = target.includes('workers.dev');
      $('playerHint').textContent =
        'Playing MP4: ' + (srcObj.qualityLabel || srcObj.name || 'Direct Stream') +
        (isEdge ? ' \xB7 Cloudflare Edge (0 Server Load)' : ' \xB7 Direct/Proxy Ready') +
        (muteSec > 0 ? ' \xB7 Auto-Mute Intro: 0-' + muteSec + 's' : '') +
        ' \xB7 APK Direct CDN URL: ' + (srcObj.url || '').slice(0, 80);
    };

    const loadEmbedSource = (embObj) => {
      video.pause();
      video.removeAttribute('src');
      video.classList.add('hidden');
      if (embObj.sandbox) {
        iframe.setAttribute('sandbox', embObj.sandbox);
      } else {
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-presentation');
      }
      iframe.classList.remove('hidden');
      iframe.src = embObj.url;
      $('playerHint').textContent =
        'Playing Ad-Free Sandboxed Embed: ' + (embObj.name || 'HD Embed') +
        ' \xB7 Popup/Redirect Ads Blocked (0 Vercel Load)' +
        (apkDirectVideo[0] ? ' \xB7 APK Direct MP4 also ready in sources[]' : '');
    };

    browserPlayableVideo.slice(0, 4).forEach((srcObj, idx) => {
      const btn = document.createElement('button');
      btn.className = idx === 0 && embeds.length === 0 ? '' : 'sec';
      btn.textContent = (srcObj.quality ? srcObj.quality + 'p' : srcObj.qualityLabel || 'HD') + ' MP4';
      btn.addEventListener('click', () => loadVideoSource(srcObj));
      qBox.appendChild(btn);
    });

    embeds.slice(0, 3).forEach((embObj, idx) => {
      const btn = document.createElement('button');
      btn.className = browserPlayableVideo.length === 0 && idx === 0 ? '' : 'blue';
      btn.textContent = (embObj.name || ('Embed ' + (idx + 1))).replace(/\\s*\xB7\\s*/g, ' ');
      btn.addEventListener('click', () => loadEmbedSource(embObj));
      qBox.appendChild(btn);
    });

    if (browserPlayableVideo.length > 0) {
      loadVideoSource(browserPlayableVideo[0]);
    } else if (embeds.length > 0) {
      loadEmbedSource(embeds[0]);
    }
    try {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch {}
  }

  async function executeRequest(pathStr) {
    const key = ($('apiKeyInput').value || '').trim();
    const cleanPath = pathStr.startsWith('/') ? pathStr : '/' + pathStr;
    $('customPathInput').value = cleanPath;

    if (!key) {
      $('jsonOut').textContent = 'Please paste your API key in Step 1 first.';
      $('respMeta').textContent = 'Missing API key';
      return;
    }

    $('jsonOut').textContent = 'Loading ' + cleanPath + ' ...';
    $('respMeta').textContent = 'Fetching...';
    const t0 = performance.now();

    try {
      const res = await fetch(cleanPath, {
        headers: { 'x-api-key': key },
      });
      const elapsed = Math.round(performance.now() - t0);
      const quotaLeft = res.headers.get('x-quota-remaining');
      const planHdr = res.headers.get('x-plan');
      const text = await res.text();

      let parsed = null;
      try {
        parsed = JSON.parse(text);
        lastJsonText = JSON.stringify(parsed, null, 2);
      } catch {
        lastJsonText = text;
      }

      $('jsonOut').textContent = lastJsonText;
      const metaParts = ['HTTP ' + res.status, elapsed + ' ms'];
      if (planHdr) metaParts.push('Plan: ' + planHdr);
      if (quotaLeft !== null) metaParts.push('Quota left today: ' + quotaLeft);
      $('respMeta').textContent = metaParts.join(' \xB7 ');

      if (parsed && parsed.ok) {
        renderPlayerIfAvailable(parsed);
      } else {
        $('playerCard').classList.add('hidden');
      }

      if (cleanPath.startsWith('/api/v1/status') && parsed) {
        updateKeyStatusBar(res.ok, parsed, quotaLeft);
      }
    } catch (err) {
      $('respMeta').textContent = 'Network Error';
      $('jsonOut').textContent = String(err && err.message ? err.message : err);
    }
  }

  function updateKeyStatusBar(ok, data, quotaLeft) {
    const bar = $('keyStatusBar');
    bar.classList.remove('hidden');
    bar.textContent = '';

    const badge = document.createElement('span');
    badge.className = ok && data && data.ok ? 'badge' : 'badge err';
    badge.textContent = ok && data && data.ok ? 'ACTIVE KEY' : 'INVALID / EXPIRED';
    bar.appendChild(badge);

    const info = document.createElement('span');
    if (ok && data && data.clientPlan) {
      const cp = data.clientPlan;
      let expText = 'Lifetime';
      if (cp.expiresAt) {
        const expMs = new Date(cp.expiresAt).getTime();
        const remMs = expMs - Date.now();
        if (remMs <= 0) {
          expText = 'Expired';
        } else if (remMs < 3600000) {
          expText = Math.max(1, Math.ceil(remMs / 60000)) + 'm left';
        } else if (remMs < 86400000) {
          const hrs = Math.floor(remMs / 3600000);
          const mins = Math.floor((remMs % 3600000) / 60000);
          expText = hrs + 'h ' + mins + 'm left';
        } else {
          const days = Math.floor(remMs / 86400000);
          const hrs = Math.floor((remMs % 86400000) / 3600000);
          expText = days + 'd ' + hrs + 'h left (' + new Date(expMs).toISOString().slice(0, 10) + ')';
        }
      }
      const dailyNum = Number(cp.dailyLimit || 0);
      const dailyText = dailyNum === 0
        ? 'Unlimited'
        : dailyNum.toLocaleString() + (quotaLeft !== null && quotaLeft !== 'unlimited' ? ' (Left: ' + quotaLeft + ')' : '');
      info.textContent =
        'Client: ' + cp.label +
        ' \xB7 Plan: ' + cp.plan +
        ' \xB7 Expires: ' + expText +
        ' \xB7 Daily Limit: ' + dailyText;
    } else {
      info.textContent = (data && data.error) || 'Could not verify API key.';
    }
    bar.appendChild(info);
  }

  $('checkKeyBtn').addEventListener('click', () => executeRequest('/api/v1/status'));
  $('demoPlayMbBtn').addEventListener('click', () => {
    const q = encodeURIComponent(($('queryInput').value || 'Squid Game').trim());
    const se = encodeURIComponent($('seasonInput').value || '1');
    const ep = encodeURIComponent($('episodeInput').value || '1');
    executeRequest('/api/v1/stream?title=' + q + '&se=' + se + '&ep=' + ep);
  });
  $('demoPlayMlbdBtn').addEventListener('click', async () => {
    const key = ($('apiKeyInput').value || '').trim();
    if (!key) {
      $('jsonOut').textContent = 'Please paste your API key in Step 1 first.';
      $('respMeta').textContent = 'Missing API key';
      return;
    }
    $('respMeta').textContent = 'Finding playable MovieLinkBD title...';
    $('jsonOut').textContent = 'Loading MovieLinkBD catalog to launch instant demo video...';
    try {
      const catRes = await fetch('/api/v1/catalog?category=/&page=1&source=movielinkbd', {
        headers: { 'x-api-key': key },
      });
      const catData = await catRes.json();
      const catItems = (catData && catData.movielinkbd && Array.isArray(catData.movielinkbd.items))
        ? catData.movielinkbd.items
        : Array.isArray(catData && catData.items)
          ? catData.items
          : [];
      const firstMovie = catItems.find((it) => it && it.path && String(it.path).startsWith('/movie/')) || catItems[0] || null;
      if (firstMovie && firstMovie.path) {
        await executeRequest('/api/v1/stream?path=' + encodeURIComponent(firstMovie.path));
      } else {
        await executeRequest('/api/v1/catalog?category=/&page=1&source=movielinkbd');
      }
    } catch (err) {
      $('respMeta').textContent = 'Demo Error';
      $('jsonOut').textContent = String(err && err.message ? err.message : err);
    }
  });
  $('demoReelsBtn').addEventListener('click', () => {
    const lang = encodeURIComponent($('langSelect').value || 'en');
    executeRequest('/api/v1/reels?type=all&page=1&perPage=10&lang=' + lang);
  });
  $('sendCustomBtn').addEventListener('click', () => executeRequest($('customPathInput').value));
  $('runSelectedBtn').addEventListener('click', () => {
    executeRequest(buildPath($('endpointSelect').value));
  });
  $('endpointSelect').addEventListener('change', () => {
    $('customPathInput').value = buildPath($('endpointSelect').value);
  });

  document.querySelectorAll('button[data-ep]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tpl = btn.getAttribute('data-ep') || '/api/v1/home?source=all';
      executeRequest(buildPath(tpl));
    });
  });

  $('copyUrlBtn').addEventListener('click', async () => {
    const key = ($('apiKeyInput').value || 'YOUR_API_KEY').trim();
    const p = $('customPathInput').value.trim();
    const sep = p.includes('?') ? '&' : '?';
    const full = origin + (p.startsWith('/') ? p : '/' + p) + sep + 'apiKey=' + encodeURIComponent(key);
    try {
      await navigator.clipboard.writeText(full);
      showCopyMsg('Copied full browser-ready URL!');
    } catch {
      showCopyMsg(full);
    }
  });

  $('copyFetchBtn').addEventListener('click', async () => {
    const key = ($('apiKeyInput').value || 'YOUR_API_KEY').trim();
    const p = $('customPathInput').value.trim();
    const code =
      'const res = await fetch("' + origin + (p.startsWith('/') ? p : '/' + p) + '", {\\n' +
      '  headers: { "x-api-key": "' + key + '" }\\n' +
      '});\\nconst data = await res.json();\\nconsole.log(data);';
    try {
      await navigator.clipboard.writeText(code);
      showCopyMsg('Copied JavaScript fetch snippet!');
    } catch {
      showCopyMsg('Copy failed \u2014 select from response panel.');
    }
  });

  $('copyJsonBtn').addEventListener('click', async () => {
    if (!lastJsonText) return;
    try {
      await navigator.clipboard.writeText(lastJsonText);
      showCopyMsg('Copied JSON response!');
    } catch {
      showCopyMsg('Could not copy automatically.');
    }
  });

  if (urlKey) {
    executeRequest('/api/v1/status');
  }
})();
</script>
</body>
</html>`;
}

// server/cloudflareEdge.ts
import crypto2 from "crypto";
function getCloudflareWorkerBaseUrl() {
  const raw = String(process.env.CLOUDFLARE_WORKER_URL || "").trim();
  if (!raw || !/^https?:\/\//i.test(raw)) return "";
  return raw.replace(/\/+$/, "");
}
function getCloudflareWorkerSecret() {
  return String(process.env.CF_WORKER_SECRET || "").trim();
}
function isCloudflareEdgeEnabled() {
  return getCloudflareWorkerBaseUrl().length > 0;
}
function canCloudflareOffloadStreamUrl(targetUrl) {
  if (!isCloudflareEdgeEnabled()) return false;
  try {
    const host = new URL(targetUrl).hostname.toLowerCase();
    if (host === "hakunaymatata.com" || host.endsWith(".hakunaymatata.com")) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
function inferDefaultStreamReferer(targetUrl) {
  if (/workers\.dev|r2\.dev|fsldownload|movielinkbd|fsl\.movielink\.tv|movielink\.tv/i.test(targetUrl)) {
    return "https://movielinkbd.at/";
  }
  return "https://movie-box.co/";
}
function buildCloudflareEdgeUrl(targetUrl, opts = {}) {
  const base = getCloudflareWorkerBaseUrl();
  if (!base) return null;
  const cleanTarget = (targetUrl || "").trim();
  if (!/^https?:\/\//i.test(cleanTarget)) return null;
  const kind = opts.kind === "sub" ? "sub" : "stream";
  if (kind === "stream" && !canCloudflareOffloadStreamUrl(cleanTarget)) {
    return null;
  }
  const ttlSec = Math.max(60, Math.min(24 * 3600, opts.ttlSec ?? 6 * 3600));
  const exp = Math.floor(Date.now() / 1e3) + ttlSec;
  const u = Buffer.from(cleanTarget, "utf8").toString("base64url");
  const referer = (opts.referer || inferDefaultStreamReferer(cleanTarget)).trim();
  const params = new URLSearchParams();
  params.set("u", u);
  params.set("exp", String(exp));
  if (referer) {
    params.set("r", referer);
  }
  if (kind === "stream") {
    if (opts.download) params.set("dl", "1");
    if (opts.filename) {
      const safeName = opts.filename.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 96);
      if (safeName) params.set("name", safeName);
    }
  } else if (opts.format === "vtt") {
    params.set("format", "vtt");
  }
  const secret = getCloudflareWorkerSecret();
  if (secret) {
    const sig = crypto2.createHmac("sha256", secret).update(`${kind}:${u}:${exp}`).digest("base64url");
    params.set("sig", sig);
  }
  return `${base}/${kind}?${params.toString()}`;
}

// server/unifiedApiV1.ts
var MB_PRIMARY_API = "https://h5-api.aoneroom.com";
var MB_LATEST_WEB = "https://moviebox01.com";
var MB_CLASSIC_WEB = "https://movie-box.co";
var MB_THEMOVIEBOX_WEB = "https://themoviebox.xyz";
var MB_SPORTS_API = "https://h5-sport-api.aoneroom.com";
var MB_API_HOSTS = [MB_PRIMARY_API, MB_LATEST_WEB, MB_CLASSIC_WEB, MB_THEMOVIEBOX_WEB];
var ALLOWED_MB_LANGS = /* @__PURE__ */ new Set([
  "en",
  "hi",
  "ar",
  "fr",
  "id",
  "ur",
  "fil",
  "bn",
  "es",
  "pt",
  "ru",
  "tr",
  "vi",
  "th",
  "zh"
]);
function resolveRequestLang(req) {
  const raw = String(req.query.lang || req.headers["x-request-lang"] || "en").trim().toLowerCase();
  return ALLOWED_MB_LANGS.has(raw) ? raw : "en";
}
var MLBD_OTT_PLATFORMS = [
  { slug: "chorki", name: "Chorki", path: "/ott/chorki" },
  { slug: "hoichoi", name: "Hoichoi", path: "/ott/hoichoi" },
  { slug: "bongo", name: "Bongo", path: "/ott/bongo" },
  { slug: "deepto", name: "DeeptoPlay", path: "/ott/deepto" },
  { slug: "iscreen", name: "iScreen", path: "/ott/iscreen" },
  { slug: "netflix", name: "Netflix", path: "/ott/netflix" },
  { slug: "prime", name: "Prime Video", path: "/ott/prime" },
  { slug: "jiohotstar", name: "JioHotstar", path: "/ott/jiohotstar" },
  { slug: "zee5", name: "ZEE5", path: "/ott/zee5" },
  { slug: "sonyliv", name: "SonyLIV", path: "/ott/sonyliv" },
  { slug: "mxplayer", name: "MX Player", path: "/ott/mxplayer" },
  { slug: "crunchyroll", name: "Crunchyroll", path: "/ott/crunchyroll" },
  { slug: "disney", name: "Disney+", path: "/ott/disney" },
  { slug: "hbomax", name: "HBO Max", path: "/ott/hbomax" },
  { slug: "hulu", name: "Hulu", path: "/ott/hulu" },
  { slug: "paramount", name: "Paramount+", path: "/ott/paramount" },
  { slug: "viki", name: "Rakuten Viki", path: "/ott/viki" }
];
var MLBD_COLLECTIONS = [
  { slug: "bangla-web-series", name: "Bangla Web Series", path: "/collection/bangla-web-series" },
  { slug: "best-bangla-dubbed-movies", name: "Best Bangla Dubbed Movies", path: "/collection/best-bangla-dubbed-movies" },
  { slug: "best-of-2025", name: "Best of 2025", path: "/collection/best-of-2025" },
  { slug: "mcu-marvel-cinematic-universe", name: "MCU (Marvel Cinematic Universe)", path: "/collection/mcu-marvel-cinematic-universe" },
  { slug: "dc-universe-dceu-dcu", name: "DC Universe (DCEU / DCU)", path: "/collection/dc-universe-dceu-dcu" },
  { slug: "south-indian-blockbusters", name: "South Indian Blockbusters", path: "/collection/south-indian-blockbusters" },
  { slug: "korean-drama-must-watch", name: "Korean Drama Must Watch", path: "/collection/korean-drama-must-watch" },
  { slug: "top-rated-hindi-dubbed-action", name: "Top Rated Hindi Dubbed Action", path: "/collection/top-rated-hindi-dubbed-action" },
  { slug: "horror-night", name: "Horror Night", path: "/collection/horror-night" },
  { slug: "thriller-mystery", name: "Thriller & Mystery", path: "/collection/thriller-mystery" },
  { slug: "family-animation", name: "Family & Animation", path: "/collection/family-animation" },
  { slug: "romantic-movies", name: "Romantic Movies", path: "/collection/romantic-movies" },
  { slug: "shah-rukh-khan-collection", name: "Shah Rukh Khan Collection", path: "/collection/shah-rukh-khan-collection" },
  { slug: "salman-khan-collection", name: "Salman Khan Collection", path: "/collection/salman-khan-collection" }
];
var MLBD_LANGUAGES = [
  "bangla",
  "bangla-dubbed",
  "hindi",
  "hindi-dubbed",
  "dual-audio",
  "english",
  "tamil",
  "telugu",
  "malayalam",
  "kannada",
  "korean",
  "japanese",
  "chinese",
  "indonesian",
  "turkish",
  "spanish",
  "french",
  "german",
  "italian",
  "portuguese",
  "punjabi",
  "marathi",
  "gujrati",
  "malaysian",
  "vietnamese",
  "others"
];
var MLBD_GENRES = [
  "action",
  "adventure",
  "animation",
  "biographical",
  "comedy",
  "crime",
  "documentary",
  "drama",
  "family",
  "fantasy",
  "historical",
  "horror",
  "music",
  "musical",
  "mystery",
  "romance",
  "sci-fi",
  "sports",
  "superhero",
  "survival",
  "suspense",
  "thriller",
  "war"
];
var MLBD_FILTER_OPTIONS = {
  categories: ["movies", "series", "kdrama", "anime", "bollywood", "hollywood", "south"],
  genres: [
    "action",
    "adventure",
    "animation",
    "comedy",
    "crime",
    "documentary",
    "drama",
    "family",
    "fantasy",
    "history",
    "horror",
    "music",
    "mystery",
    "romance",
    "scifi",
    "thriller",
    "war",
    "western",
    "sport",
    "biography"
  ],
  languages: [
    "bangla",
    "hindi",
    "hindidub",
    "dual",
    "english",
    "korean",
    "japanese",
    "chinese",
    "tamil",
    "telugu",
    "malayalam"
  ]
};
var MB_RANKING_PRESETS = {
  top: "872031290915189720",
  trending: "872031290915189720",
  movies: "filter:movies",
  hollywood: "filter:hollywood",
  action: "7269188813871016696",
  series: "filter:series",
  anime: "filter:anime",
  animation: "filter:animation",
  kdrama: "filter:kdrama",
  bollywood: "filter:bollywood"
};
var MB_RANKING_FILTER_SPECS = {
  movies: {
    title: "Top Movies",
    body: { channelId: 1, sort: "Hottest" },
    mlbdPath: "/type/movies"
  },
  hollywood: {
    title: "Top Hollywood Movies",
    body: { channelId: 1, country: "United States", sort: "Hottest" },
    mlbdPath: "/language/english"
  },
  series: {
    title: "Top TV Series",
    body: { channelId: 2, sort: "Hottest" },
    mlbdPath: "/type/series"
  },
  anime: {
    title: "Top Anime",
    body: { channelId: 1006, country: "Japan", sort: "Hottest" },
    mlbdPath: "/anime"
  },
  animation: {
    title: "Top Animation",
    body: { channelId: 1006, sort: "Hottest" },
    mlbdPath: "/genre/animation"
  },
  action: {
    title: "Top Action Movies",
    body: { channelId: 1, genre: "Action", sort: "Hottest" },
    mlbdPath: "/genre/action"
  },
  kdrama: {
    title: "Top K-Drama",
    body: { channelId: 2, country: "Korea", sort: "Hottest" },
    mlbdPath: "/drama"
  },
  bollywood: {
    title: "Top Bollywood Movies",
    body: { channelId: 1, country: "India", sort: "Hottest" },
    mlbdPath: "/bollywood"
  }
};
var UA_DESKTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var BoundedTtlCache = class {
  constructor(maxEntries) {
    this.map = /* @__PURE__ */ new Map();
    this.maxEntries = maxEntries;
  }
  get(key) {
    const hit = this.map.get(key);
    if (!hit) return void 0;
    if (hit.expiresAt <= Date.now()) {
      if (hit.staleUntil <= Date.now()) this.map.delete(key);
      return void 0;
    }
    return hit.data;
  }
  getWithStale(key) {
    const hit = this.map.get(key);
    if (!hit) return void 0;
    const now = Date.now();
    if (hit.staleUntil <= now) {
      this.map.delete(key);
      return void 0;
    }
    return { data: hit.data, isStale: hit.expiresAt <= now };
  }
  set(key, data, ttlMs, staleGraceMs) {
    if (this.map.size >= this.maxEntries && !this.map.has(key)) {
      const oldest = this.map.keys().next().value;
      if (oldest !== void 0) this.map.delete(oldest);
    }
    const now = Date.now();
    const grace = staleGraceMs ?? Math.max(ttlMs * 3, 15 * 6e4);
    this.map.set(key, { data, expiresAt: now + ttlMs, staleUntil: now + ttlMs + grace });
  }
  size() {
    return this.map.size;
  }
  sweepExpired() {
    const now = Date.now();
    for (const [key, entry] of this.map.entries()) {
      if (!entry || entry.staleUntil <= now) {
        this.map.delete(key);
      }
    }
  }
};
var GEO_REGION_PRESETS = {
  bd: { label: "bangladesh", ip: "103.106.238.10", timezone: "Asia/Dhaka", country: "BD" },
  in: { label: "india", ip: "103.21.124.10", timezone: "Asia/Kolkata", country: "IN" },
  global: { label: "global", timezone: "UTC" }
};
function resolveRequestGeoRegion(req) {
  const raw = String(req.query.region || "").trim().toLowerCase();
  if (String(req.query.raw || "").trim() === "1" || raw === "global" || raw === "all" || raw === "raw") {
    return "global";
  }
  if (raw === "in" || raw === "india") return "in";
  return "bd";
}
function generateMovieBoxClientToken(clockOffsetSec = 0) {
  const ts = Math.floor(Date.now() / 1e3) + Math.trunc(clockOffsetSec);
  const rev = String(ts).split("").reverse().join("");
  const hash = crypto3.createHash("md5").update(rev).digest("hex");
  return `${ts},${hash}`;
}
function mountUnifiedApiV1AndAdmin(app, keyStore, bridge) {
  const v1Cache = new BoundedTtlCache(100);
  if (!process.env.VERCEL) {
    setInterval(() => {
      v1Cache.sweepExpired();
    }, 6e4).unref();
  }
  const inFlightUpstream = /* @__PURE__ */ new Map();
  let cachedJwtToken = "";
  let cachedJwtCookie = "";
  let jwtExpiresAt = 0;
  let serverClockOffsetSec = 0;
  let inFlightJwtPromise = null;
  async function ensureMovieBoxJwt(force = false) {
    if (!force && cachedJwtToken && jwtExpiresAt > Date.now()) {
      return { token: cachedJwtToken, cookie: cachedJwtCookie };
    }
    if (!force && inFlightJwtPromise) {
      return inFlightJwtPromise;
    }
    const task = (async () => {
      for (const host of MB_API_HOSTS) {
        try {
          const res = await fetch(`${host}/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox`, {
            headers: {
              "User-Agent": UA_DESKTOP,
              Accept: "application/json",
              Referer: `${MB_LATEST_WEB}/`,
              "X-Forwarded-For": GEO_REGION_PRESETS.bd.ip,
              "X-Real-IP": GEO_REGION_PRESETS.bd.ip,
              "X-Client-Info": JSON.stringify({ timezone: "Asia/Dhaka", country: "BD" }),
              "X-Vip-Restrict": "0",
              "X-No-High-Risk-Restrict": "1",
              "X-Request-Lang": "en"
            },
            signal: AbortSignal.timeout(4e3)
          });
          const serverDateHdr = res.headers.get("date");
          if (serverDateHdr) {
            const parsedMs = Date.parse(serverDateHdr);
            if (Number.isFinite(parsedMs)) {
              serverClockOffsetSec = Math.round((parsedMs - Date.now()) / 1e3);
            }
          }
          const getSetCookie = res.headers.getSetCookie;
          const cookies = typeof getSetCookie === "function" ? getSetCookie.call(res.headers) : [];
          const cookieStr = cookies.map((c) => c.split(";")[0]).join("; ");
          const tokenFromCookie = cookieStr.match(/token=([^;]+)/)?.[1] || "";
          let tokenFromHeader = "";
          const xUser = res.headers.get("x-user") || res.headers.get("x-user-info") || "";
          if (xUser) {
            try {
              const parsed = JSON.parse(xUser);
              tokenFromHeader = parsed.token || "";
            } catch {
            }
          }
          const resolved = tokenFromHeader || tokenFromCookie;
          if (resolved) {
            cachedJwtToken = resolved;
            cachedJwtCookie = cookieStr || `token=${resolved}`;
            jwtExpiresAt = Date.now() + 90 * 6e4;
            return { token: cachedJwtToken, cookie: cachedJwtCookie };
          }
        } catch {
        }
      }
      return { token: cachedJwtToken, cookie: cachedJwtCookie };
    })();
    inFlightJwtPromise = task;
    try {
      return await task;
    } finally {
      inFlightJwtPromise = null;
    }
  }
  async function callMovieBoxUpstream(pathWithQuery, opts) {
    const reqLang = opts?.lang && ALLOWED_MB_LANGS.has(opts.lang) ? opts.lang : "en";
    const geoKey = opts?.region || "bd";
    const geo = GEO_REGION_PRESETS[geoKey];
    const cacheKey = opts?.cacheKey ? `${opts.cacheKey}:lang=${reqLang}:reg=${geoKey}` : void 0;
    const executeFetch = async () => {
      const hosts = opts?.sports ? [MB_SPORTS_API] : MB_API_HOSTS;
      const jwt = opts?.sports ? { token: "", cookie: "" } : opts?.requireJwt ? await ensureMovieBoxJwt(false) : { token: cachedJwtToken, cookie: cachedJwtCookie };
      let lastStatus = 502;
      let lastData = { code: 502, message: "Upstream unreachable" };
      let lastHost = hosts[0];
      for (let hIdx = 0; hIdx < hosts.length; hIdx++) {
        const host = hosts[hIdx];
        lastHost = host;
        try {
          const clientInfo = { timezone: geo.timezone };
          if (geo.country) clientInfo.country = geo.country;
          const headers = {
            "User-Agent": UA_DESKTOP,
            Accept: "application/json",
            "Content-Type": "application/json",
            Referer: opts?.referer || `${MB_LATEST_WEB}/`,
            "X-Client-Info": JSON.stringify(clientInfo),
            "X-Vip-Restrict": "0",
            "X-No-High-Risk-Restrict": "1",
            "X-Request-Lang": reqLang
          };
          if (geo.ip && !opts?.sports) {
            headers["X-Forwarded-For"] = geo.ip;
            headers["X-Real-IP"] = geo.ip;
          }
          if (!opts?.requireJwt && !opts?.sports) {
            headers["X-Client-Token"] = generateMovieBoxClientToken(serverClockOffsetSec);
          }
          if (!opts?.sports && jwt.token) {
            headers.Authorization = `Bearer ${jwt.token}`;
            headers["x-token"] = jwt.token;
          }
          if (!opts?.sports && jwt.cookie) {
            headers.Cookie = jwt.cookie;
          }
          const timeoutMs = hIdx === 0 ? 4500 : 5e3;
          const res = await fetch(`${host}${pathWithQuery}`, {
            method: opts?.method || "GET",
            headers,
            body: opts?.body ? JSON.stringify(opts.body) : void 0,
            signal: AbortSignal.timeout(timeoutMs)
          });
          lastStatus = res.status;
          const json = await res.json();
          lastData = json;
          if (res.status === 400 || json.code === 400) {
            const fresh = await ensureMovieBoxJwt(true);
            delete headers["X-Client-Token"];
            if (fresh.token) {
              headers.Authorization = `Bearer ${fresh.token}`;
              headers["x-token"] = fresh.token;
              headers.Cookie = fresh.cookie;
            }
            const retry = await fetch(`${host}${pathWithQuery}`, {
              method: opts?.method || "GET",
              headers,
              body: opts?.body ? JSON.stringify(opts.body) : void 0,
              signal: AbortSignal.timeout(5e3)
            });
            lastStatus = retry.status;
            const retryJson = await retry.json();
            lastData = retryJson;
            if (retry.ok && (retryJson.code === 0 || retryJson.code === void 0)) {
              const payload = retryJson.data ?? retryJson;
              if (cacheKey && opts?.cacheTtlMs) v1Cache.set(cacheKey, payload, opts.cacheTtlMs);
              return { ok: true, status: 200, host, data: payload };
            }
          }
          if (res.ok && (json.code === 0 || json.code === void 0)) {
            const payload = json.data ?? json;
            if (cacheKey && opts?.cacheTtlMs) v1Cache.set(cacheKey, payload, opts.cacheTtlMs);
            return { ok: true, status: 200, host, data: payload };
          }
        } catch (err) {
          lastData = { error: err?.message || "Network timeout" };
        }
      }
      return { ok: false, status: lastStatus, host: lastHost, data: lastData };
    };
    if (cacheKey) {
      const hit = v1Cache.getWithStale(cacheKey);
      if (hit) {
        if (hit.isStale && !inFlightUpstream.has(cacheKey)) {
          const bgRefresh = executeFetch().finally(() => {
            inFlightUpstream.delete(cacheKey);
          });
          inFlightUpstream.set(cacheKey, bgRefresh);
        }
        return { ok: true, status: 200, host: hit.isStale ? "ram-swr" : "ram-cache", data: hit.data };
      }
      const existing = inFlightUpstream.get(cacheKey);
      if (existing) {
        return existing;
      }
      const promise = executeFetch().finally(() => {
        inFlightUpstream.delete(cacheKey);
      });
      inFlightUpstream.set(cacheKey, promise);
      return promise;
    }
    return executeFetch();
  }
  function extractOriginHost(req) {
    const raw = String(req.headers.origin || req.headers.referer || "").trim();
    if (!raw) return "";
    try {
      return new URL(raw).hostname.toLowerCase();
    } catch {
      return "";
    }
  }
  function getPublicApiOrigin(req) {
    const reqHost = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
    const reqProto = String(req.headers["x-forwarded-proto"] || req.protocol || "https").split(",")[0].trim();
    if (reqHost && !/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(reqHost)) {
      return `${reqProto}://${reqHost}`.replace(/\/+$/, "");
    }
    const hfSpaceUrl = process.env.SPACE_HOST ? `https://${String(process.env.SPACE_HOST).trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "")}` : "";
    const vercelHost = String(
      process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || ""
    ).trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    const vercelUrl = vercelHost ? `https://${vercelHost}` : "";
    const envOrigin = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || hfSpaceUrl || vercelUrl || "").trim().replace(/\/+$/, "");
    if (envOrigin.startsWith("https://")) return envOrigin;
    return reqHost ? `${reqProto}://${reqHost}`.replace(/\/+$/, "") : "";
  }
  function buildStreamPlaybackHeaders(directUrl, sourceHint) {
    const isMlbd = sourceHint === "movielinkbd" || /workers\.dev|r2\.dev|fsldownload|movielinkbd|fsl\.movielink\.tv|movielink\.tv/i.test(directUrl || "");
    if (isMlbd) {
      const mlbdOrigin = bridge.getActiveMlbdOrigin();
      return {
        Referer: `${mlbdOrigin}/`,
        Origin: mlbdOrigin,
        "User-Agent": UA_DESKTOP
      };
    }
    return {
      Referer: `${MB_CLASSIC_WEB}/`,
      Origin: MB_CLASSIC_WEB,
      "User-Agent": UA_DESKTOP
    };
  }
  function isMlbdHtmlDownloadPageUrl(url) {
    if (!url) return false;
    return /movielinkbd\.[a-z]{2,6}\/file\//i.test(url) || /^\/file\//i.test(url);
  }
  function isDirectMediaFileUrl(url) {
    if (!url || !/^https?:\/\//i.test(url)) return false;
    if (isMlbdHtmlDownloadPageUrl(url)) return false;
    return /\.(mp4|m3u8|mkv|webm|m4v)(\?|$)/i.test(url) || /fsl\.movielink\.tv\/d\/|fsldownload\.com\/|bcdnxw\.|pbcdnw\.|aoneroom\.com|hakunaymatata\.com/i.test(url);
  }
  function isDirectPlayableMediaSource(src, resolvedUrl) {
    if (!resolvedUrl) return false;
    if (src.type === "iframe") return false;
    if (isMlbdHtmlDownloadPageUrl(resolvedUrl)) return false;
    if (/vidsrc|2embed|multiembed|autoembed|superembed|embed\.su|smashy|vidlink\.pro|moviesapi|videasy|embed\//i.test(
      resolvedUrl
    )) {
      return false;
    }
    return src.type === "mp4" || src.type === "hls" || src.type === "mkv" || /\.(mp4|m3u8|mkv|webm)(\?|$)/i.test(resolvedUrl) || /fsl\.movielink\.tv\/d\/|fsldownload\.com\//i.test(resolvedUrl) || resolvedUrl.includes("/api/mb-stream") || resolvedUrl.includes("/api/mb-ep-stream");
  }
  function toClientPlayableUrl(rawOrProxied, apiOrigin, rawApiKey) {
    const clean = (rawOrProxied || "").trim();
    if (!clean) return { url: "", isDirectMedia: false };
    const appendKey = (absUrl) => {
      if (!rawApiKey) return absUrl;
      const sep = absUrl.includes("?") ? "&" : "?";
      return `${absUrl}${sep}api_key=${encodeURIComponent(rawApiKey)}`;
    };
    const isV1ServerStreamProxyEnabled = () => {
      const raw = String(process.env.ENABLE_V1_STREAM_PROXY ?? "").trim().toLowerCase();
      return !(raw === "false" || raw === "0" || raw === "off" || raw === "no");
    };
    const buildProxyFromDirect = (directHttpUrl) => {
      if (!/^https?:\/\//i.test(directHttpUrl)) return void 0;
      if (isMlbdHtmlDownloadPageUrl(directHttpUrl)) return void 0;
      const isHls = /\.m3u8(\?|$)/i.test(directHttpUrl);
      if (!isHls && isCloudflareEdgeEnabled()) {
        const cfUrl = buildCloudflareEdgeUrl(directHttpUrl, { kind: "stream" });
        if (cfUrl) return cfUrl;
      }
      if (!isV1ServerStreamProxyEnabled()) return void 0;
      if (!apiOrigin || !bridge.encodeGatewayUrl) return void 0;
      const endpoint = isHls ? "/api/mb-stream" : "/api/mb-stream.mp4";
      const tok = bridge.encodeGatewayUrl(directHttpUrl);
      return appendKey(`${apiOrigin}${endpoint}?t=${encodeURIComponent(tok)}`);
    };
    if (/^https?:\/\//i.test(clean)) {
      const direct = isDirectMediaFileUrl(clean);
      return {
        url: clean,
        ...direct ? { proxyUrl: buildProxyFromDirect(clean) } : {},
        isDirectMedia: direct
      };
    }
    const decodedDirect = bridge.decodeGatewayUrl ? bridge.decodeGatewayUrl(clean) : "";
    const absoluteProxy = apiOrigin && clean.startsWith("/") ? appendKey(`${apiOrigin}${clean}`) : clean;
    if (clean.startsWith("/api/mb-ep-stream")) {
      let resolveStreamUrl;
      try {
        const u = new URL(clean, "http://localhost");
        const sid = u.searchParams.get("subjectId") || "";
        const dp = u.searchParams.get("detailPath") || "movie";
        const se = u.searchParams.get("se") || "1";
        const ep = u.searchParams.get("ep") || "1";
        if (sid && apiOrigin) {
          resolveStreamUrl = appendKey(
            `${apiOrigin}/api/v1/stream?subjectId=${encodeURIComponent(sid)}&detailPath=${encodeURIComponent(dp)}&se=${encodeURIComponent(se)}&ep=${encodeURIComponent(ep)}`
          );
        }
      } catch {
      }
      return {
        url: absoluteProxy,
        proxyUrl: absoluteProxy,
        resolveStreamUrl,
        isDirectMedia: true
      };
    }
    if (decodedDirect && isMlbdHtmlDownloadPageUrl(decodedDirect)) {
      return {
        url: absoluteProxy,
        proxyUrl: absoluteProxy,
        isDirectMedia: true
      };
    }
    if (decodedDirect && /^https?:\/\//i.test(decodedDirect)) {
      const cleanProxy = buildProxyFromDirect(decodedDirect);
      return {
        url: decodedDirect,
        ...cleanProxy ? { proxyUrl: cleanProxy } : {},
        isDirectMedia: true
      };
    }
    return { url: absoluteProxy, proxyUrl: absoluteProxy, isDirectMedia: false };
  }
  function mapClientSources(sources, apiOrigin, rawApiKey, opts) {
    const directOnly = opts?.directOnly !== false;
    const mapped = [];
    for (const src of sources || []) {
      const resolved = toClientPlayableUrl(src.url, apiOrigin, rawApiKey);
      const finalUrl = resolved.url || src.url;
      if (directOnly && !isDirectPlayableMediaSource(src, finalUrl)) {
        continue;
      }
      const isHls = src.type === "hls" || /\.m3u8(\?|$)/i.test(finalUrl);
      const isMkv = src.type === "mkv" || /\.mkv(\?|$)/i.test(finalUrl);
      const format = src.type === "iframe" ? "iframe" : isHls ? "hls" : isMkv ? "mkv" : "mp4";
      const resolvedDl = src.downloadUrl ? toClientPlayableUrl(src.downloadUrl, apiOrigin, rawApiKey).url : void 0;
      const isAlreadyProxy = finalUrl.includes("/api/mb-stream") || finalUrl.includes("/api/mb-ep-stream");
      const resolveUrl = resolved.resolveStreamUrl || opts?.resolveStreamUrl;
      mapped.push({
        ...src,
        type: format === "iframe" ? "iframe" : format,
        format,
        url: finalUrl,
        headers: isAlreadyProxy ? {} : buildStreamPlaybackHeaders(finalUrl, opts?.sourceHint),
        proxyHeaders: {},
        ...resolved.proxyUrl ? { proxyUrl: resolved.proxyUrl } : {},
        ...resolveUrl ? { resolveStreamUrl: resolveUrl } : {},
        ...resolvedDl ? { downloadUrl: resolvedDl } : {}
      });
    }
    return mapped;
  }
  function mapClientDownloadButtons(buttons, apiOrigin, rawApiKey) {
    return (buttons || []).map((btn) => {
      const resolved = toClientPlayableUrl(btn.url, apiOrigin, rawApiKey);
      const finalUrl = resolved.url || btn.url;
      const isDirectMedia = Boolean(resolved.isDirectMedia) && !isMlbdHtmlDownloadPageUrl(finalUrl);
      const edgeOnlyProxy = resolved.proxyUrl && resolved.proxyUrl.includes("workers.dev") ? resolved.proxyUrl : void 0;
      return {
        ...btn,
        url: finalUrl,
        isDirectMedia,
        ...isDirectMedia && edgeOnlyProxy ? { proxyUrl: edgeOnlyProxy } : {},
        ...isDirectMedia ? { headers: buildStreamPlaybackHeaders(finalUrl) } : {}
      };
    });
  }
  const MUSIC_CLIP_TITLE_RX = /\b(?:lyrical|full\s*video\s*song|official\s*(?:music\s*)?video|video\s*song|audio\s*song|jukebox|dj\s*remix|\(remix\)|teaser\s*trailer|official\s*teaser|promo\s*song|theme\s*song|ost\s*video|status\s*video|ringtone)\b/i;
  function isMusicOrYoutubeJunk(title, durationSec, subjectType) {
    if (subjectType === 6 || subjectType === 9) return true;
    const t = (title || "").trim();
    if (!t) return true;
    if (MUSIC_CLIP_TITLE_RX.test(t)) return true;
    const pipeCount = (t.match(/\|/g) || []).length;
    if (pipeCount >= 3 && (durationSec > 0 && durationSec < 1200)) return true;
    if (pipeCount >= 4) return true;
    if (subjectType === 1 && durationSec > 0 && durationSec < 600 && /\b(?:song|remix|ft\.|feat\.|official\s*video|teaser|trailer|shorts|reel)\b/i.test(t)) {
      return true;
    }
    return false;
  }
  function transliterateV1Query(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed || !/[\u0980-\u09FF]/.test(trimmed)) return trimmed;
    const phraseMap = [
      [/গোপাল\s*ভাঁড়|গোপাল\s*ভার|গোপাল/gi, "Gopal Bhar"],
      [/গোলমাল/gi, "Golmaal"],
      [/তুফান/gi, "Toofan"],
      [/বহুরূপী/gi, "Bohurupi"],
      [/বরবাদ/gi, "Borbaad"],
      [/তাণ্ডব|তান্ডব/gi, "Taandob"],
      [/দাগি/gi, "Daagi"],
      [/চক্কর/gi, "Chokkor"],
      [/জংলি/gi, "Jongli"],
      [/সুড়ঙ্গ|সুড়ঙ্গ|সুরঙ্গ/gi, "Surongo"],
      [/প্রিয়তমা|প্রিয়তমা/gi, "Priyotoma"],
      [/রাজকুমার/gi, "Rajkumar"],
      [/দরদ/gi, "Dorod"],
      [/হাওয়া|হাওয়া/gi, "Hawa"],
      [/পরাণ|পরান/gi, "Poran"],
      [/ব্যাচেলর\s*পয়েন্ট|ব্যাচেলর\s*পয়েন্ট/gi, "Bachelor Point"],
      [/মির্জাপুর/gi, "Mirzapur"],
      [/পঞ্চায়েত|পঞ্চায়েত/gi, "Panchayat"],
      [/পুষ্পা/gi, "Pushpa"],
      [/কেজিএফ/gi, "KGF"],
      [/বাহুবলী/gi, "Baahubali"],
      [/সালার/gi, "Salaar"],
      [/কল্কি/gi, "Kalki"],
      [/পাঠান/gi, "Pathaan"],
      [/জওয়ান|জওয়ান/gi, "Jawan"],
      [/অ্যানিম্যাল|এনিমেল/gi, "Animal"],
      [/স্ত্রী/gi, "Stree"],
      [/দৃশ্যম/gi, "Drishyam"],
      [/স্কুইড\s*গেম/gi, "Squid Game"],
      [/ওয়ান\s*পিস|ওয়ান\s*পিস/gi, "One Piece"],
      [/নারুতো|নারুটো/gi, "Naruto"],
      [/সোলো\s*লেভেলিং/gi, "Solo Leveling"],
      [/ডেমন\s*স্লেয়ার|ডেমন\s*স্লেয়ার/gi, "Demon Slayer"],
      [/ড্রাগন\s*বল/gi, "Dragon Ball"],
      [/অ্যানিমে|এনিমে/gi, "Anime"],
      [/হিন্দি/gi, "Hindi"],
      [/বাংলা/gi, "Bangla"],
      [/নাটক/gi, "Natok"],
      [/মুভি|সিনেমা/gi, "Movie"],
      [/সিরিজ/gi, "Series"]
    ];
    let out = trimmed;
    for (const [rx, rep] of phraseMap) {
      out = out.replace(rx, ` ${rep} `);
    }
    if (/[\u0980-\u09FF]/.test(out)) {
      const charMap = {
        "\u0985": "o",
        "\u0986": "a",
        "\u0987": "i",
        "\u0988": "i",
        "\u0989": "u",
        "\u098A": "u",
        "\u098B": "ri",
        "\u098F": "e",
        "\u0990": "oi",
        "\u0993": "o",
        "\u0994": "ou",
        "\u0995": "k",
        "\u0996": "kh",
        "\u0997": "g",
        "\u0998": "gh",
        "\u0999": "ng",
        "\u099A": "ch",
        "\u099B": "chh",
        "\u099C": "j",
        "\u099D": "jh",
        "\u099E": "n",
        "\u099F": "t",
        "\u09A0": "th",
        "\u09A1": "d",
        "\u09A2": "dh",
        "\u09A3": "n",
        "\u09A4": "t",
        "\u09A5": "th",
        "\u09A6": "d",
        "\u09A7": "dh",
        "\u09A8": "n",
        "\u09AA": "p",
        "\u09AB": "ph",
        "\u09AC": "b",
        "\u09AD": "bh",
        "\u09AE": "m",
        "\u09AF": "j",
        "\u09B0": "r",
        "\u09B2": "l",
        "\u09B6": "sh",
        "\u09B7": "sh",
        "\u09B8": "s",
        "\u09B9": "h",
        "\u09A1\u09BC": "r",
        "\u09DC": "r",
        "\u09A2\u09BC": "rh",
        "\u09DD": "rh",
        "\u09AF\u09BC": "y",
        "\u09DF": "y",
        "\u09CE": "t",
        "\u0982": "ng",
        "\u0983": "h",
        "\u0981": "",
        "\u09BE": "a",
        "\u09BF": "i",
        "\u09C0": "i",
        "\u09C1": "u",
        "\u09C2": "u",
        "\u09C3": "ri",
        "\u09C7": "e",
        "\u09C8": "oi",
        "\u09CB": "o",
        "\u09CC": "ou",
        "\u09CD": "",
        "\u09BC": ""
      };
      out = Array.from(out).map((ch) => charMap[ch] !== void 0 ? charMap[ch] : ch).join("");
    }
    return out.replace(/\s{2,}/g, " ").trim() || trimmed;
  }
  const ADULT_GENRE_RX = /\b(?:erotic|adult|porn|pornographic|hentai|ecchi|18\+|xxx|softcore|nsfw|hot)\b/i;
  const ADULT_TEXT_RX = /\b(?:18\+|xxx|porn|erotic|softcore|hentai|ullu|kooku|altbalaji|fliz|hotshots|uncut\s*(?:18|hot|web)|sex\s+and\s+truth|kamakatha|desix|onlyfans|nude\s+scene|adult\s+only|bhabhi\s*uncut|charmsukh|gandii\s*baat|palang\s*tod|mastram|panty\s+the\s+animation)\b/i;
  function detectAdultContent(meta) {
    if (Boolean(meta.isPornographic) || Boolean(meta.isAdult)) return true;
    const p = String(meta.path || "").toLowerCase();
    if (p.includes("18plus") || p.includes("adult18")) return true;
    if (meta.genre && ADULT_GENRE_RX.test(meta.genre)) return true;
    if (meta.title && ADULT_TEXT_RX.test(meta.title)) return true;
    if (meta.description && /\b(?:erotic|pornograph|softcore|18\+|adult\s+film|explicit\s+sex)\b/i.test(meta.description)) {
      return true;
    }
    return false;
  }
  function shouldExcludeAdult(req, _explicitCategory = "") {
    const rawExcl = String(req.query.excludeAdult ?? req.query.hideAdult ?? req.query.safe ?? "").trim().toLowerCase();
    const rawIncl = String(req.query.includeAdult ?? "").trim().toLowerCase();
    if (rawExcl === "true" || rawExcl === "1" || rawExcl === "yes") return true;
    if (rawExcl === "false" || rawExcl === "0" || rawExcl === "no") return false;
    if (rawIncl === "true" || rawIncl === "1" || rawIncl === "yes") return false;
    if (rawIncl === "false" || rawIncl === "0" || rawIncl === "no") return true;
    return false;
  }
  function shouldFilterForeignRegional(req) {
    const region = String(req.query.region || "").trim().toLowerCase();
    const raw = String(req.query.raw || "").trim();
    if (region === "global" || region === "all" || region === "raw" || raw === "1") return false;
    return true;
  }
  const IRRELEVANT_REGIONAL_SHELF_RX = /(?:^|[\s\-_/])bet\+(?:$|[\s\-_/])|\b(?:nollywood|ghallywood|must-watch\s*black|african|africa|swahili|yoruba|hausa|igbo|ghana|nigeria|kenya|bl\s*story)\b/i;
  const IRRELEVANT_REGIONAL_COUNTRY_RX = /\b(?:nigeria|ghana|kenya|tanzania|uganda|zimbabwe|cameroon|senegal|ethiopia|south\s*africa|congo|ivory\s*coast|cote\s*d'?ivoire|rwanda|zambia|malawi|namibia|botswana|mozambique|angola|mali|niger|benin|togo|burkina)\b/i;
  const IRRELEVANT_REGIONAL_GENRE_RX = /\b(?:nollywood|ghallywood|yoruba|hausa|igbo|swahili)\b/i;
  const IRRELEVANT_HOT_SEARCH_RX = /\b(?:kwa\s*baba|sistas|tyler\s*perry|nollywood|jenifa|black\s*shows|bet\+)\b/i;
  function isIrrelevantForeignCard(card) {
    if (card.country && IRRELEVANT_REGIONAL_COUNTRY_RX.test(card.country)) return true;
    if (card.genre && IRRELEVANT_REGIONAL_GENRE_RX.test(card.genre)) return true;
    if (card.title && /\b(?:tyler\s*perry|kwa\s*baba|jenifa|nollywood|ghallywood|yoruba|the\s+gospel\s+of\s+christmas)\b/i.test(card.title)) {
      return true;
    }
    return false;
  }
  function isIrrelevantRawMovieBoxSubject(raw) {
    if (!raw || typeof raw !== "object") return false;
    const s = raw;
    const country = String(s.countryName || s.country || "").trim();
    if (country && IRRELEVANT_REGIONAL_COUNTRY_RX.test(country)) return true;
    const genre = String(s.genre || "").trim();
    if (genre && IRRELEVANT_REGIONAL_GENRE_RX.test(genre)) return true;
    const title = String(s.title || "").trim();
    if (title && /\b(?:tyler\s*perry|kwa\s*baba|jenifa|nollywood|ghallywood|yoruba|the\s+gospel\s+of\s+christmas)\b/i.test(title)) {
      return true;
    }
    return false;
  }
  function normalizeForTitleMatch(raw) {
    let s = String(raw || "").toLowerCase().replace(/\b(?:[a-z]\.){2,}[a-z]?/g, (m) => m.replace(/\./g, "")).replace(/\((?:19|20)\d{2}\)/g, " ").replace(/\[[^\]]*\]/g, " ").replace(/\b(?:s\d+(?:-s?\d+)?|season\s*\d+|ep(?:isode)?\s*\d+(?:-\d+)?|complete(?:d)?|full\s*(?:movie|series|hd)|web-?dl|hdtc|hdts|cam|4k|1080p|720p|480p|bangla|bengali|hindi|english|dubbed|dual\s*audio|multi\s*audio|org|added|watch|online|download)\b/gi, " ").replace(/[^a-z0-9\u0980-\u09ff]+/g, " ").replace(/\s+/g, " ").trim();
    const withoutBareYear = s.replace(/\b(?:19|20)\d{2}\b/g, " ").replace(/\s+/g, " ").trim();
    if (withoutBareYear.length >= 2) {
      s = withoutBareYear;
    }
    return s;
  }
  const MATCH_STOPWORDS = /* @__PURE__ */ new Set([
    "the",
    "a",
    "an",
    "of",
    "in",
    "on",
    "at",
    "to",
    "for",
    "and",
    "or",
    "is",
    "are",
    "with",
    "from",
    "by",
    "part",
    "movie",
    "series"
  ]);
  function extractSequelNumbers(normText) {
    const tokens = normText.split(" ").filter(Boolean);
    if (tokens.length <= 1) return [];
    return tokens.slice(1).filter((t) => /^[2-9]$/.test(t));
  }
  function computeTitleMatchScore(query, candidateTitle) {
    const qNorm = normalizeForTitleMatch(query);
    const cNorm = normalizeForTitleMatch(candidateTitle);
    if (!qNorm || !cNorm) return 0;
    if (qNorm === cNorm) return 1;
    const qSeqNums = extractSequelNumbers(qNorm);
    const cTokensRaw = cNorm.split(" ").filter(Boolean);
    const missingRequiredSequel = qSeqNums.length > 0 && !qSeqNums.every((num) => cTokensRaw.includes(num));
    const escapedQ = qNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?:^|\\s)${escapedQ}(?:\\s|$)`).test(cNorm)) {
      const lengthRatio = qNorm.length / Math.max(cNorm.length, 1);
      const base = Math.min(0.96, 0.8 + lengthRatio * 0.16);
      return missingRequiredSequel ? base * 0.5 : base;
    }
    const qAllTokens = qNorm.split(" ").filter(Boolean);
    const cAllTokens = cTokensRaw;
    const qSig = qAllTokens.filter((t) => (t.length >= 2 || /^[2-9]$/.test(t)) && !MATCH_STOPWORDS.has(t));
    const cSig = cAllTokens.filter((t) => (t.length >= 2 || /^[2-9]$/.test(t)) && !MATCH_STOPWORDS.has(t));
    const qTokens = qSig.length > 0 ? qSig : qAllTokens;
    const cTokens = cSig.length > 0 ? cSig : cAllTokens;
    if (qTokens.length === 0 || cTokens.length === 0) return 0;
    if (qTokens.length >= 3 && cTokens.length === 1) return 0;
    const usedCandidateIdx = /* @__PURE__ */ new Set();
    const unmatchedQueryTokens = [];
    let matched = 0;
    let exactTokenMatches = 0;
    for (const qt of qTokens) {
      const exactIdx = cTokens.findIndex((ct, idx) => !usedCandidateIdx.has(idx) && ct === qt);
      if (exactIdx !== -1) {
        usedCandidateIdx.add(exactIdx);
        matched += 1;
        exactTokenMatches += 1;
      } else {
        unmatchedQueryTokens.push(qt);
      }
    }
    for (const qt of unmatchedQueryTokens) {
      if (qt.length < 4) continue;
      const prefixIdx = cTokens.findIndex(
        (ct, idx) => !usedCandidateIdx.has(idx) && ct.length >= 4 && (ct.startsWith(qt) || qt.startsWith(ct))
      );
      if (prefixIdx !== -1) {
        usedCandidateIdx.add(prefixIdx);
        matched += 0.65;
      }
    }
    const queryCoverage = Math.min(1, matched / qTokens.length);
    const candidateCoverage = Math.min(1, matched / Math.max(cTokens.length, 1));
    if (qTokens.length >= 2 && exactTokenMatches === 0) return 0;
    if (qTokens.length >= 2 && (queryCoverage < 0.55 || matched <= 1 && queryCoverage < 0.65)) return 0;
    if (qTokens.length >= 3 && exactTokenMatches < 2 && queryCoverage < 0.7) return 0;
    const rawScore = queryCoverage * 0.75 + candidateCoverage * 0.25;
    return missingRequiredSequel ? rawScore * 0.52 : rawScore;
  }
  function findStrictTitleMatch(query, items, getTitle, minScore = 0.62) {
    let best = null;
    for (const item of items) {
      const score = computeTitleMatchScore(query, getTitle(item));
      if (score >= minScore && (!best || score > best.score)) {
        best = { item, score };
      }
    }
    return best;
  }
  function mapMovieBoxRawSubjectToCard(rawInput, bannerImageOverride) {
    if (!rawInput || typeof rawInput !== "object") return null;
    const raw = rawInput;
    const subjectId = String(raw.subjectId || raw.id || "").trim();
    const rawTitle = String(raw.title || raw.name || "").trim();
    if (!subjectId || !rawTitle) return null;
    const subjectType = Number(raw.subjectType || 1);
    const durationSec = Number(raw.duration || 0) || 0;
    if (isMusicOrYoutubeJunk(rawTitle, durationSec, subjectType)) return null;
    const rawDetailPath = String(raw.detailPath || "").trim();
    const slugFallback = rawTitle.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
    const detailPath = rawDetailPath || slugFallback || "movie";
    const itemPath = `/mb/${subjectId}/${detailPath}`;
    const releaseDate = String(raw.releaseDate || "").trim();
    const year = releaseDate.includes("-") ? releaseDate.split("-")[0] : releaseDate.slice(0, 4);
    const hasYear = /\b(19|20)\d{2}\b/.test(rawTitle);
    const displayTitle = year.length === 4 && !hasYear ? `${rawTitle} (${year})` : rawTitle;
    const coverObj = raw.cover;
    const imageObj = raw.image;
    const stillsObj = raw.stills;
    const poster = String(coverObj?.url || imageObj?.url || stillsObj?.url || bannerImageOverride || "").trim();
    const bannerImage = String(bannerImageOverride || stillsObj?.url || imageObj?.url || coverObj?.url || "").trim();
    const rawRate = Number(raw.imdbRatingValue || raw.imdbRate || 0);
    const ratingStr = rawRate > 0 ? rawRate.toFixed(1) : "8.0";
    const genre = String(raw.genre || "").trim();
    const country = String(raw.countryName || "").trim();
    const corner = String(raw.corner || "").trim().toUpperCase();
    const description = String(raw.description || "").trim();
    let typeBadge = "MOVIE";
    if (subjectType === 1006 || genre.toUpperCase().includes("ANIMATION") || genre.toUpperCase().includes("ANIME")) {
      typeBadge = subjectType === 2 || genre.toUpperCase().includes("ANIME") ? "ANIME" : "MOVIE";
    } else if (subjectType === 2 || subjectType === 7) {
      typeBadge = /KOREA|CHINA|TURKEY/i.test(country) ? "DRAMA" : "SERIES";
    }
    const dubsArr = Array.isArray(raw.dubs) ? raw.dubs.map((d) => String(d?.lanName || "").trim()).filter(Boolean) : [];
    let language = "ENGLISH";
    if (/BENGALI|BANGLA/i.test(corner) || /\[(bengali|bangla)\]/i.test(rawTitle)) {
      language = "BANGLA DUBBED";
    } else if (/HINDI/i.test(corner) || /\[hindi\]/i.test(rawTitle)) {
      language = /INDIA/i.test(country) ? "HINDI" : "HINDI DUBBED";
    } else if (corner) {
      language = corner;
    } else if (dubsArr.length > 0) {
      language = dubsArr[0].toUpperCase();
    } else if (/BANGLADESH/i.test(country)) {
      language = "BANGLA";
    } else if (/INDIA/i.test(country)) {
      language = "HINDI";
    } else if (/KOREA/i.test(country)) {
      language = "KOREAN";
    } else if (/JAPAN/i.test(country)) {
      language = "JAPANESE";
    }
    const epMatch = rawTitle.match(/\bS\d+(?:-S?\d+)?/i);
    const episodePill = subjectType === 2 || subjectType === 7 ? epMatch ? epMatch[0].toUpperCase() : "FULL SERIES" : "";
    const isAdult = detectAdultContent({
      isPornographic: raw.isPornographic,
      title: rawTitle,
      genre,
      description,
      path: itemPath
    });
    return {
      id: `mb_${subjectId}`,
      source: "moviebox",
      subjectId,
      detailPath,
      title: displayTitle,
      url: itemPath,
      path: itemPath,
      poster,
      previewImage: bannerImage || poster,
      bannerImage: bannerImage || poster,
      description: description || void 0,
      country: country || void 0,
      genre: genre || void 0,
      sportGenre: genre || void 0,
      year: year.length === 4 ? year : void 0,
      durationSec: durationSec > 0 ? durationSec : void 0,
      quality: /\[cam\]|\bhdtc\b|\bhdts\b/i.test(rawTitle) ? "CAM / HDTC" : "1080p FHD",
      views: `\u2605 ${ratingStr}`,
      rating: ratingStr,
      language,
      typeBadge,
      timeAgo: year.length === 4 ? year : "HD Release",
      episodePill,
      isPinned: false,
      isAdult
    };
  }
  function tagMovieBoxCards(items) {
    const normalized = bridge.normalizeCards(items);
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const item of normalized) {
      if (!item.path || !item.path.startsWith("/mb/")) continue;
      if (seen.has(item.path)) continue;
      seen.add(item.path);
      const parts = item.path.replace(/^\/mb\//, "").split("/").filter(Boolean);
      const isAdult = detectAdultContent({
        isAdult: item.isAdult,
        title: item.title,
        genre: item.sportGenre,
        description: item.description,
        path: item.path
      });
      out.push({
        ...item,
        isAdult,
        source: "moviebox",
        subjectId: parts[0] || "",
        detailPath: parts[1] || "movie",
        bannerImage: item.previewImage || item.poster
      });
    }
    return out;
  }
  function tagMovieLinkBdCards(items) {
    const normalized = bridge.normalizeCards(items);
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const item of normalized) {
      if (!item.path || item.path.startsWith("/mb/")) continue;
      if (seen.has(item.path)) continue;
      seen.add(item.path);
      const isAdult = detectAdultContent({
        isAdult: item.isAdult,
        title: item.title,
        genre: item.sportGenre,
        description: item.description,
        path: item.path
      });
      out.push({
        ...item,
        isAdult,
        source: "movielinkbd"
      });
    }
    return out;
  }
  function parseMovieBoxHomeExact(rawHomeData, opts) {
    const excludeAdult = opts?.excludeAdult === true;
    const filterForeign = opts?.filterForeign !== false;
    const data = rawHomeData && typeof rawHomeData === "object" ? rawHomeData : {};
    const ops = Array.isArray(data.operatingList) ? data.operatingList : [];
    const platforms = Array.isArray(data.platformList) ? data.platformList.map((p) => ({
      name: String(p.name || p.title || "").trim(),
      logo: String(p.logo || p.icon || p.uploadBy || "").trim(),
      raw: p
    })) : [];
    const heroSlideshow = [];
    const seenBanner = /* @__PURE__ */ new Set();
    const categories = [];
    const seenShelfTitles = /* @__PURE__ */ new Set();
    const shelves = [];
    ops.forEach((op, idx) => {
      const opType = String(op.type || "").trim();
      const opTitle = String(op.title || "").trim();
      if (opType === "BANNER") {
        const bannerObj = op.banner;
        const bItems = Array.isArray(bannerObj?.items) ? bannerObj.items : [];
        for (const bItem of bItems) {
          if (Number(bItem.subjectType) === 0 && !bItem.subject) continue;
          const bannerImg = String(bItem.image?.url || "").trim();
          const hasRealSubject = Boolean(bItem.subject && typeof bItem.subject === "object");
          const subjectObj = hasRealSubject ? bItem.subject : bItem;
          const mapped = mapMovieBoxRawSubjectToCard(subjectObj, bannerImg);
          if (!mapped || seenBanner.has(mapped.path)) continue;
          if (!hasRealSubject && (!mapped.subjectId || mapped.subjectId === "0")) continue;
          if (/\b(?:get\s+free\s+premium|invite\s+friends|join\s+moviebox|download\s+app|vip\s+pass|subscribe\s+now)\b/i.test(
            mapped.title
          )) {
            continue;
          }
          if (excludeAdult && mapped.isAdult) continue;
          if (filterForeign && isIrrelevantForeignCard(mapped)) continue;
          seenBanner.add(mapped.path);
          heroSlideshow.push(mapped);
        }
      } else if (opType === "FILTER" && Array.isArray(op.filters)) {
        for (const f of op.filters) {
          const fTitle = String(f.title || "").trim();
          const fImg = String(f.image?.url || "").trim();
          const fQuery = String(f.query || "").trim();
          if (fTitle) {
            categories.push({ title: fTitle, image: fImg, query: fQuery });
          }
        }
      } else {
        if (filterForeign && opTitle && IRRELEVANT_REGIONAL_SHELF_RX.test(opTitle)) return;
        if (excludeAdult && opTitle && /\b(?:adult|18\+|erotic|midnight)\b/i.test(opTitle)) return;
        const normShelfKey = opTitle.replace(/[^\p{L}\p{N}\s]+/gu, " ").toLowerCase().replace(/\s+/g, " ").trim();
        if (normShelfKey && seenShelfTitles.has(normShelfKey)) return;
        const rawSubjects = Array.isArray(op.subjects) ? op.subjects : [];
        const mappedItems = [];
        const seenShelf = /* @__PURE__ */ new Set();
        for (const s of rawSubjects) {
          const card = mapMovieBoxRawSubjectToCard(s);
          if (!card || seenShelf.has(card.path)) continue;
          if (excludeAdult && card.isAdult) continue;
          if (filterForeign && isIrrelevantForeignCard(card)) continue;
          seenShelf.add(card.path);
          mappedItems.push(card);
        }
        if (opTitle && mappedItems.length > 0) {
          if (normShelfKey) seenShelfTitles.add(normShelfKey);
          shelves.push({
            id: `mb-shelf-${idx}`,
            position: Number(op.position ?? idx),
            type: opType || "SUBJECTS_MOVIE",
            title: opTitle,
            itemCount: mappedItems.length,
            items: mappedItems
          });
        }
      }
    });
    return {
      heroSlideshow,
      categories,
      platforms,
      shelves,
      rawOperatingCount: ops.length
    };
  }
  app.get("/admin", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.send(renderAdminPortalHtml());
  });
  app.get(["/tester", "/trial"], (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.send(renderClientTesterHtml());
  });
  app.get("/api/admin/status", (_req, res) => {
    const telegramConfigured = Boolean(
      (process.env.TELEGRAM_BOT_TOKEN || "").trim() && (process.env.TELEGRAM_ADMIN_IDS || "").trim()
    );
    res.json({
      ok: true,
      setupRequired: keyStore.isAdminSetupRequired(),
      envSecretConfigured: Boolean((process.env.ADMIN_API_SECRET || "").trim()),
      telegramBotActive: telegramConfigured,
      storageBackend: keyStore.getStorageBackendLabel(),
      plans: SUBSCRIPTION_PLANS
    });
  });
  app.post("/api/admin/setup", async (req, res) => {
    const password = String(req.body?.password || "");
    const result = await keyStore.claimFirstRunAdminPassword(password);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    const session = keyStore.issueAdminSessionToken();
    res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  });
  app.post("/api/admin/login", (req, res) => {
    if (keyStore.isAdminSetupRequired()) {
      res.status(409).json({ ok: false, setupRequired: true, error: "Complete first-run admin password setup first." });
      return;
    }
    const password = String(req.body?.password || "");
    if (!keyStore.verifyAdminPassword(password)) {
      res.status(401).json({ ok: false, error: "Invalid admin password." });
      return;
    }
    const session = keyStore.issueAdminSessionToken();
    res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  });
  const requireAdminAuth = (req, res, next) => {
    const authHeader = String(req.headers.authorization || "");
    const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (bearer && keyStore.verifyAdminSessionToken(bearer)) {
      next();
      return;
    }
    const adminSecretHeader = String(req.headers["x-admin-secret"] || "").trim();
    if (adminSecretHeader && keyStore.verifyAdminPassword(adminSecretHeader)) {
      next();
      return;
    }
    res.status(401).json({ ok: false, error: "Admin authentication required." });
  };
  app.get("/api/admin/keys", requireAdminAuth, (_req, res) => {
    res.json({
      ok: true,
      stats: keyStore.getStats(),
      cacheEntries: v1Cache.size(),
      mlbdActiveMirror: bridge.getActiveMlbdOrigin(),
      keys: keyStore.listKeys()
    });
  });
  app.post("/api/admin/keys", requireAdminAuth, async (req, res) => {
    const body = req.body || {};
    const plan = keyStore.normalizePlan(body.plan || "1m");
    if (!plan) {
      res.status(400).json({
        ok: false,
        error: "Invalid plan. Use 1h, 6h, 12h, 24h, 3d, 7d, 15d, 1m, 2m, 3m, 6m, 1y, or lifetime."
      });
      return;
    }
    const parseList = (v) => Array.isArray(v) ? v.map(String) : typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : [];
    try {
      const created = await keyStore.createKey({
        label: String(body.label || "Client Key"),
        plan,
        allowedDomains: parseList(body.allowedDomains),
        allowedPackages: parseList(body.allowedPackages),
        dailyLimit: body.dailyLimit,
        minuteLimit: body.minuteLimit
      });
      res.status(201).json({
        ok: true,
        apiKey: created.rawKey,
        record: { ...created.record, keyHash: void 0 }
      });
    } catch (err) {
      res.status(400).json({ ok: false, error: err?.message || "Could not create API key." });
    }
  });
  app.get("/api/admin/keys/expiring", requireAdminAuth, (req, res) => {
    const hours = Math.max(1, Math.min(168, parseInt(String(req.query.hours || "24"), 10) || 24));
    res.json({ ok: true, hours, keys: keyStore.listExpiringSoon(hours) });
  });
  app.post("/api/admin/keys/purge-expired", requireAdminAuth, async (_req, res) => {
    const removed = await keyStore.purgeExpiredKeys();
    res.json({ ok: true, removed, stats: keyStore.getStats() });
  });
  app.post("/api/admin/keys/:id/reset-quota", requireAdminAuth, (req, res) => {
    const rec = keyStore.resetDailyQuota(req.params.id);
    if (!rec) {
      res.status(404).json({ ok: false, error: "Key not found." });
      return;
    }
    res.json({ ok: true, record: { ...rec, keyHash: void 0 } });
  });
  app.post("/api/admin/keys/:id/quota", requireAdminAuth, async (req, res) => {
    const body = req.body || {};
    const rawDaily = String(body.dailyLimit ?? "").trim().toLowerCase();
    const daily = rawDaily === "unlimited" || rawDaily === "0" ? 0 : Number(body.dailyLimit);
    if (!Number.isFinite(daily) || daily !== 0 && daily < 50) {
      res.status(400).json({ ok: false, error: "dailyLimit must be 0 (unlimited) or a number >= 50." });
      return;
    }
    let min;
    if (body.minuteLimit !== void 0 && String(body.minuteLimit).trim() !== "") {
      const rawMin = String(body.minuteLimit).trim().toLowerCase();
      min = rawMin === "unlimited" || rawMin === "0" ? 0 : Number(body.minuteLimit);
      if (!Number.isFinite(min) || min !== 0 && min < 10) {
        res.status(400).json({ ok: false, error: "minuteLimit must be 0 (unlimited) or a number >= 10." });
        return;
      }
    }
    const updated = await keyStore.updateKeyQuota(req.params.id, daily, min);
    if (!updated) {
      res.status(404).json({ ok: false, error: "Key not found." });
      return;
    }
    res.json({ ok: true, record: { ...updated, keyHash: void 0 } });
  });
  app.post("/api/admin/keys/:id/renew", requireAdminAuth, async (req, res) => {
    const plan = keyStore.normalizePlan(String(req.body?.plan || "1m"));
    if (!plan) {
      res.status(400).json({ ok: false, error: "Invalid renewal plan." });
      return;
    }
    const updated = await keyStore.renewKey(req.params.id, plan);
    if (!updated) {
      res.status(404).json({ ok: false, error: "API key not found." });
      return;
    }
    res.json({ ok: true, record: { ...updated, keyHash: void 0 } });
  });
  app.post("/api/admin/keys/:id/status", requireAdminAuth, async (req, res) => {
    const rawStatus = String(req.body?.status || "").toLowerCase();
    if (rawStatus !== "active" && rawStatus !== "paused" && rawStatus !== "revoked") {
      res.status(400).json({ ok: false, error: "Status must be active, paused, or revoked." });
      return;
    }
    const updated = await keyStore.setKeyStatus(req.params.id, rawStatus);
    if (!updated) {
      res.status(404).json({ ok: false, error: "API key not found." });
      return;
    }
    res.json({ ok: true, record: { ...updated, keyHash: void 0 } });
  });
  app.delete("/api/admin/keys/:id", requireAdminAuth, async (req, res) => {
    const deleted = await keyStore.deleteKey(req.params.id);
    if (!deleted) {
      res.status(404).json({ ok: false, error: "API key not found." });
      return;
    }
    res.json({ ok: true });
  });
  app.get("/api/admin/health", requireAdminAuth, async (_req, res) => {
    const [mlbdOrigin, mbHome, mbSports] = await Promise.all([
      bridge.discoverMlbdOrigin(true),
      callMovieBoxUpstream("/wefeed-h5api-bff/subject/trending?page=1&perPage=2"),
      callMovieBoxUpstream("/wefeed-h5api-bff/live/league-tab", { sports: true })
    ]);
    res.json({
      ok: true,
      movieBoxApi: { ok: mbHome.ok, host: mbHome.host, status: mbHome.status },
      movieBoxSports: { ok: mbSports.ok, host: mbSports.host, status: mbSports.status },
      movieLinkBd: { ok: Boolean(mlbdOrigin), activeMirror: mlbdOrigin },
      telegramBot: bridge.getTelegramBotStatus ? bridge.getTelegramBotStatus() : null,
      storage: keyStore.getStats()
    });
  });
  app.post("/api/admin/telegram/sync", requireAdminAuth, async (_req, res) => {
    if (!bridge.syncTelegramWebhook) {
      res.status(503).json({ ok: false, error: "Telegram bot controller unavailable." });
      return;
    }
    const result = await bridge.syncTelegramWebhook();
    res.json({
      ...result,
      status: bridge.getTelegramBotStatus ? bridge.getTelegramBotStatus() : null
    });
  });
  app.use("/api/v1", async (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, HEAD, OPTIONS");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Range, Authorization, x-api-key, X-App-Package, x-cp-sig, x-cp-client"
    );
    res.setHeader(
      "Access-Control-Expose-Headers",
      "Content-Length, Content-Range, Accept-Ranges, Content-Type, X-Plan, X-Quota-Remaining, X-Plan-Expires"
    );
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    const hasInternalSig = Boolean(req.headers["x-cp-sig"]) && req.headers["x-cp-client"] === "cp-web-v4";
    const rawKey = String(req.headers["x-api-key"] || req.query.api_key || req.query.apiKey || "").trim();
    if (!rawKey && hasInternalSig) {
      next();
      return;
    }
    await keyStore.refreshFromCloudIfStale(false, 12e4);
    const originHost = extractOriginHost(req);
    const appPackage = String(req.headers["x-app-package"] || "").trim();
    let check = keyStore.validateRequestKey(rawKey, originHost, appPackage);
    if (!check.ok && rawKey && check.status === 403) {
      await keyStore.refreshFromCloudIfStale(true, 0);
      check = keyStore.validateRequestKey(rawKey, originHost, appPackage);
    }
    if (!check.ok) {
      res.status(check.status || 403).json({
        ok: false,
        error: check.error || "Unauthorized",
        hint: "Pass a valid API key in the x-api-key header, ?api_key=, or ?apiKey= parameter. Contact admin to get a Trial / Monthly / Lifetime key."
      });
      return;
    }
    if (check.record) {
      res.setHeader("X-Plan", check.record.plan);
      res.setHeader("X-Quota-Remaining", check.remainingDaily === null ? "unlimited" : String(check.remainingDaily ?? 0));
      if (check.record.expiresAt) {
        res.setHeader("X-Plan-Expires", new Date(check.record.expiresAt).toISOString());
      } else {
        res.setHeader("X-Plan-Expires", "lifetime");
      }
      res.locals.apiKeyRecord = check.record;
    }
    next();
  });
  app.get("/api/v1/status", (_req, res) => {
    const rec = res.locals.apiKeyRecord;
    res.json({
      ok: true,
      version: "v2.4.0-cloudflare-edge-offload",
      strictSourceSeparation: true,
      corsEnabled: "*",
      range206ProxySupported: true,
      cloudflareEdgeOffload: isCloudflareEdgeEnabled(),
      supportedLanguages: Array.from(ALLOWED_MB_LANGS),
      streamMode: isCloudflareEdgeEnabled() ? "direct-with-cloudflare-edge-proxy" : "direct-with-cors-206-proxy-backup",
      upstreamSources: {
        movieBoxPrimary: MB_PRIMARY_API,
        movieBoxWeb: [MB_LATEST_WEB, MB_CLASSIC_WEB, MB_THEMOVIEBOX_WEB],
        movieBoxSports: MB_SPORTS_API,
        movieLinkBdActive: bridge.getActiveMlbdOrigin()
      },
      clientPlan: rec ? {
        label: rec.label,
        plan: rec.plan,
        planLabel: SUBSCRIPTION_PLANS[rec.plan]?.label || rec.plan,
        expiresAt: rec.expiresAt ? new Date(rec.expiresAt).toISOString() : "lifetime",
        expiresInSeconds: rec.expiresAt ? Math.max(0, Math.floor((rec.expiresAt - Date.now()) / 1e3)) : null,
        unlimitedDaily: rec.dailyLimit === 0,
        dailyLimit: rec.dailyLimit === 0 ? "unlimited" : rec.dailyLimit,
        minuteLimit: rec.minuteLimit === 0 ? "unlimited" : rec.minuteLimit
      } : {
        label: "Internal Client",
        plan: "internal",
        planLabel: "Internal",
        expiresAt: "lifetime",
        expiresInSeconds: null,
        unlimitedDaily: true,
        dailyLimit: "unlimited",
        minuteLimit: "unlimited"
      },
      endpoints: [
        "GET /api/v1/home?source=all|moviebox|movielinkbd&lang=en (Exact MovieBox Slideshow + Shelves + Separate MovieLinkBD Hubs)",
        "GET /api/v1/categories (Complete Directory of ALL MovieBox Channels + 17 MovieLinkBD OTTs, 14 Collections, 26 Languages, 23 Genres, 18+, WWE)",
        "GET /api/v1/catalog?category=/ott/chorki|/adult18plus|/web/midnight|/collection/mcu-marvel-cinematic-universe|/language/bangla-dubbed&page=1&source=all",
        "GET /api/v1/search?q=Inception&page=1&subjectType=0&source=all|moviebox|movielinkbd&lang=en",
        "GET /api/v1/suggest?q=Squid&perPage=10&source=all|moviebox|movielinkbd&lang=en",
        "GET /api/v1/hot-search?lang=en",
        "GET /api/v1/trending?page=1&perPage=28&lang=en",
        "GET /api/v1/ranking?id=872031290915189720&list=top|movies|series|anime&source=all&page=1&lang=en",
        "GET /api/v1/filter?source=all|moviebox|movielinkbd&channelId=1&cat=movies&genre=action&lang=bangla&year=2025&page=1",
        "GET /api/v1/filter-options?lang=en (Both MovieBox & MovieLinkBD Filter Trees)",
        "GET /api/v1/platform?platform=Netflix|chorki|hoichoi|bongo|deepto|iscreen|zee5|prime&source=all&page=1",
        "GET /api/v1/details?title=Squid+Game  OR  ?id=<id>&slug=<slug>  OR  ?source=movielinkbd&path=/movie/<slug>",
        "GET /api/v1/stream?title=Squid+Game&se=1&ep=1  OR  ?subjectId=<id>&detailPath=<slug>&se=0&ep=0",
        "GET /api/v1/captions?subjectId=<id>&streamId=<streamId>&detailPath=<slug>",
        "GET /api/v1/related?subjectId=<id>&page=1&perPage=18",
        "GET /api/v1/comments?subjectId=<id>&page=0&perPage=20",
        "GET /api/v1/staff?staffId=<id>&page=1&perPage=24",
        "GET /api/v1/upcoming?page=1&perPage=24&lang=en",
        "GET /api/v1/reels?type=all|trailers|shorttv&page=1&perPage=20&lang=en (Playable HD MP4 Movie Trailer Reels + Vertical ShortTV Drama Feed)",
        "GET /api/v1/bottom-tabs",
        "GET /api/v1/sports/matches",
        "GET /api/v1/sports/leagues",
        "GET /api/v1/app-info",
        "GET /api/v1/updates-24h?source=all|moviebox|movielinkbd"
      ]
    });
  });
  app.get("/api/v1/key-check", (req, res) => {
    const rec = req.apiKeyRecord;
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true, plan: rec?.plan || "internal" });
  });
  app.get("/api/v1/categories", (_req, res) => {
    res.json({
      ok: true,
      separated: true,
      supportedLanguages: Array.from(ALLOWED_MB_LANGS),
      moviebox: {
        source: "moviebox",
        hosts: [MB_PRIMARY_API, MB_LATEST_WEB, MB_CLASSIC_WEB, MB_THEMOVIEBOX_WEB],
        channels: [
          { slug: "movies", name: "Movies", path: "/web/movie", channelId: 1 },
          { slug: "tv-series", name: "TV Series", path: "/web/tv-series", channelId: 2 },
          { slug: "animated-series", name: "Animated Series / Animation", path: "/web/animated-series", channelId: 1006 },
          { slug: "midnight", name: "Midnight / Short Drama", path: "/web/midnight", channelId: 7 },
          { slug: "anime", name: "Anime", path: "/anime", channelId: 2 },
          { slug: "trending-drama", name: "Trending Drama", path: "/category/trending-drama", channelId: 2 },
          { slug: "indian-cinema", name: "Indian Cinema", path: "/category/indian-cinema", channelId: 1 },
          { slug: "western-tv", name: "Western TV", path: "/category/western-tv", channelId: 2 },
          { slug: "arabic-drama", name: "Arabic Drama", path: "/category/arabic-drama", channelId: 2 }
        ],
        rankingPresets: MB_RANKING_PRESETS,
        platforms: ["Netflix", "Prime Video", "Disney+", "Apple TV+", "HBO", "Hulu", "Paramount+", "Peacock"]
      },
      movielinkbd: {
        source: "movielinkbd",
        activeMirror: bridge.getActiveMlbdOrigin(),
        coreSections: [
          { slug: "latest", name: "Latest Uploads", path: "/" },
          { slug: "movies", name: "All Movies", path: "/type/movies" },
          { slug: "series", name: "All TV Series", path: "/type/series" },
          { slug: "bollywood", name: "Bollywood", path: "/bollywood" },
          { slug: "southIndian", name: "South Indian", path: "/southIndian" },
          { slug: "anime", name: "Anime", path: "/anime" },
          { slug: "drama", name: "K-Drama / Asian Drama", path: "/drama" },
          { slug: "ongoing", name: "Ongoing Series", path: "/ongoing" },
          { slug: "mostwatch-7d", name: "Most Watched (7 Days)", path: "/mostwatch/7d" },
          { slug: "wwe", name: "WWE / Wrestling", path: "/category/wwe" },
          { slug: "adult18plus", name: "18+ Adult", path: "/adult18plus" }
        ],
        ottPlatforms: MLBD_OTT_PLATFORMS,
        collections: MLBD_COLLECTIONS,
        languages: MLBD_LANGUAGES.map((slug) => ({ slug, path: `/language/${slug}` })),
        genres: MLBD_GENRES.map((slug) => ({ slug, path: `/genre/${slug}` })),
        filterOptions: MLBD_FILTER_OPTIONS
      },
      usageExamples: {
        chorkiOtt: "/api/v1/catalog?category=/ott/chorki&page=1&source=movielinkbd",
        platformHub: "/api/v1/platform?platform=chorki&source=all",
        adult18Plus: "/api/v1/catalog?category=/adult18plus&page=1&source=movielinkbd",
        marvelCollection: "/api/v1/catalog?category=/collection/mcu-marvel-cinematic-universe&source=movielinkbd",
        banglaDubbed: "/api/v1/catalog?category=/language/bangla-dubbed&page=1&source=all",
        movieBoxMidnight: "/api/v1/catalog?category=/web/midnight&page=1&source=moviebox",
        multiLangHome: "/api/v1/home?source=all&lang=hi",
        mlbdFilter: "/api/v1/filter?source=movielinkbd&cat=movies&genre=action&lang=bangla&year=2025"
      }
    });
  });
  let inFlightMlbdHubs = null;
  const loadMlbdHubsFresh = async () => {
    const withBudget = (p) => Promise.race([
      p,
      new Promise(
        (resolve) => setTimeout(() => resolve({ items: [], maxPage: 1 }), 2800)
      )
    ]).catch(() => ({ items: [], maxPage: 1 }));
    const [latest, bangla, bollywood, south] = await Promise.all([
      withBudget(bridge.fetchMlbdCatalog("/", 1, "")),
      withBudget(bridge.fetchMlbdCatalog("/language/bangla", 1, "")),
      withBudget(bridge.fetchMlbdCatalog("/bollywood", 1, "")),
      withBudget(bridge.fetchMlbdCatalog("/southIndian", 1, ""))
    ]);
    const built = {
      latestUploads: tagMovieLinkBdCards(latest.items),
      bangla: tagMovieLinkBdCards(bangla.items),
      bollywood: tagMovieLinkBdCards(bollywood.items),
      south: tagMovieLinkBdCards(south.items)
    };
    if (built.latestUploads.length > 0 || built.bangla.length > 0) {
      v1Cache.set("mlbd:home:hubs", built, 5 * 6e4, 25 * 6e4);
    }
    return built;
  };
  const fetchMlbdHubs = async () => {
    const hit = v1Cache.getWithStale("mlbd:home:hubs");
    if (hit) {
      if (hit.isStale && !inFlightMlbdHubs) {
        inFlightMlbdHubs = loadMlbdHubsFresh().finally(() => {
          inFlightMlbdHubs = null;
        });
      }
      return hit.data;
    }
    if (inFlightMlbdHubs) return inFlightMlbdHubs;
    inFlightMlbdHubs = loadMlbdHubsFresh().finally(() => {
      inFlightMlbdHubs = null;
    });
    return inFlightMlbdHubs;
  };
  app.get("/api/v1/home", async (req, res) => {
    const source = String(req.query.source || "all").toLowerCase();
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const includeMb = source !== "movielinkbd";
    const includeMlbd = source !== "moviebox";
    try {
      const [mbRaw, mbHotRaw, mbTrendingRaw, mlbdHubs] = await Promise.all([
        includeMb ? callMovieBoxUpstream("/wefeed-h5api-bff/home?host=movie-box.co", {
          cacheKey: "mb:home",
          cacheTtlMs: 4 * 6e4,
          lang,
          region: geoRegion
        }) : Promise.resolve(null),
        includeMb ? callMovieBoxUpstream("/wefeed-h5api-bff/subject/everyone-search", {
          cacheKey: "mb:everyone-search",
          cacheTtlMs: 10 * 6e4,
          lang,
          region: geoRegion
        }) : Promise.resolve(null),
        includeMb ? callMovieBoxUpstream("/wefeed-h5api-bff/subject/trending?page=1&perPage=24", {
          cacheKey: "mb:trending:1:24",
          cacheTtlMs: 5 * 6e4,
          lang,
          region: geoRegion
        }) : Promise.resolve(null),
        includeMlbd ? fetchMlbdHubs() : Promise.resolve(null)
      ]);
      let movieboxBlock = null;
      if (includeMb) {
        const parsedHome = mbRaw?.ok ? parseMovieBoxHomeExact(mbRaw.data, { excludeAdult, filterForeign }) : { heroSlideshow: [], categories: [], platforms: [], shelves: [], rawOperatingCount: 0 };
        const hotData = mbHotRaw?.data || {};
        let hotSearchSuggestions = Array.isArray(hotData.everyoneSearch) ? hotData.everyoneSearch.map((k) => String(k?.title || "").trim()).filter(Boolean) : [];
        if (filterForeign) {
          hotSearchSuggestions = hotSearchSuggestions.filter((kw) => !IRRELEVANT_HOT_SEARCH_RX.test(kw));
        }
        if (excludeAdult) {
          hotSearchSuggestions = hotSearchSuggestions.filter((kw) => !ADULT_TEXT_RX.test(kw));
        }
        const trendData = mbTrendingRaw?.data || {};
        const trending = Array.isArray(trendData.subjectList) ? trendData.subjectList.map((s) => mapMovieBoxRawSubjectToCard(s)).filter((c) => {
          if (!c) return false;
          if (excludeAdult && c.isAdult) return false;
          if (filterForeign && isIrrelevantForeignCard(c)) return false;
          return true;
        }) : [];
        movieboxBlock = {
          source: "moviebox",
          heroSlideshow: parsedHome.heroSlideshow,
          categories: parsedHome.categories,
          platforms: parsedHome.platforms,
          shelves: parsedHome.shelves,
          hotSearchSuggestions,
          trending,
          rawOperatingCount: parsedHome.rawOperatingCount
        };
      }
      const filterMlbdList = (list) => excludeAdult ? list.filter((c) => !c.isAdult) : list;
      const movielinkbdBlock = includeMlbd && mlbdHubs ? {
        source: "movielinkbd",
        activeMirror: bridge.getActiveMlbdOrigin(),
        latestUploads: filterMlbdList(mlbdHubs.latestUploads),
        bangla: filterMlbdList(mlbdHubs.bangla),
        bollywood: filterMlbdList(mlbdHubs.bollywood),
        south: filterMlbdList(mlbdHubs.south)
      } : null;
      const mbHasData = !includeMb || Boolean(
        movieboxBlock && (Array.isArray(movieboxBlock.shelves) && movieboxBlock.shelves.length > 0 || Array.isArray(movieboxBlock.trending) && movieboxBlock.trending.length > 0)
      );
      const mlbdHasData = !includeMlbd || Boolean(
        movielinkbdBlock && (Array.isArray(movielinkbdBlock.latestUploads) && movielinkbdBlock.latestUploads.length > 0 || Array.isArray(movielinkbdBlock.bangla) && movielinkbdBlock.bangla.length > 0)
      );
      if (mbHasData && mlbdHasData) {
        res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=600");
      } else {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-CinePulse-Cache", "skip");
      }
      res.json({
        ok: true,
        separated: true,
        source,
        excludeAdult,
        region: GEO_REGION_PRESETS[geoRegion].label,
        moviebox: movieboxBlock,
        movielinkbd: movielinkbdBlock
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err?.message || "Home fetch failed" });
    }
  });
  app.get("/api/v1/catalog", async (req, res) => {
    const category = String(req.query.category || req.query.path || "/").trim() || "/";
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const rawSearch = String(req.query.q || req.query.search || "").trim();
    const effectiveSearch = rawSearch ? transliterateV1Query(rawSearch) : "";
    const source = String(req.query.source || "all").toLowerCase();
    const excludeAdult = shouldExcludeAdult(req, category);
    const filterForeign = shouldFilterForeignRegional(req) && !rawSearch;
    const includeMb = source !== "movielinkbd";
    const includeMlbd = source !== "moviebox";
    const lowerCat = category.toLowerCase();
    let mbCategoryPath = category;
    let mbSearchOverride = effectiveSearch;
    if (!effectiveSearch) {
      if (/^\/ott\/(chorki|bongo|deepto|iscreen|hoichoi)\b/i.test(lowerCat)) {
        mbCategoryPath = "/language/bangla";
      } else if (/^\/ott\/(zee5|sonyliv|mxplayer|jiohotstar)\b/i.test(lowerCat)) {
        mbCategoryPath = "/bollywood";
      } else if (/^\/(?:category\/)?wwe\b/i.test(lowerCat)) {
        mbCategoryPath = "/";
        mbSearchOverride = "WWE";
      }
    }
    try {
      const [mbRes, mlbdRes] = await Promise.all([
        includeMb ? bridge.fetchMbCatalog(mbCategoryPath, page, mbSearchOverride).catch(() => ({ items: [], maxPage: 1 })) : Promise.resolve({ items: [], maxPage: 1 }),
        includeMlbd ? bridge.fetchMlbdCatalog(category, page, rawSearch).catch(() => ({ items: [], maxPage: 1 })) : Promise.resolve({ items: [], maxPage: 1 })
      ]);
      const mbItems = includeMb ? tagMovieBoxCards(mbRes.items).filter((c) => (!excludeAdult || !c.isAdult) && (!filterForeign || !isIrrelevantForeignCard(c))).sort((a, b) => {
        const aCam = /\[cam\]|\bhdtc\b|\bhdts\b/i.test(a.title) ? 1 : 0;
        const bCam = /\[cam\]|\bhdtc\b|\bhdts\b/i.test(b.title) ? 1 : 0;
        return aCam - bCam;
      }) : [];
      const mlbdItems = includeMlbd ? tagMovieLinkBdCards(mlbdRes.items).filter((c) => !excludeAdult || !c.isAdult) : [];
      if (includeMb && mbItems.length === 0 || includeMlbd && mlbdItems.length === 0) {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-CinePulse-Cache", "skip");
      }
      res.json({
        ok: true,
        separated: true,
        source,
        category,
        page,
        excludeAdult,
        moviebox: includeMb ? {
          source: "moviebox",
          total: mbItems.length,
          maxPage: mbRes.maxPage || 1,
          items: mbItems
        } : null,
        movielinkbd: includeMlbd ? {
          source: "movielinkbd",
          activeMirror: bridge.getActiveMlbdOrigin(),
          total: mlbdItems.length,
          maxPage: mlbdRes.maxPage || 1,
          items: mlbdItems
        } : null
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err?.message || "Catalog fetch failed" });
    }
  });
  app.get("/api/v1/search", async (req, res) => {
    const q = String(req.query.q || req.query.keyword || req.query.search || "").trim();
    const effectiveQ = transliterateV1Query(q);
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const perPage = Math.max(1, Math.min(36, parseInt(String(req.query.perPage || "24"), 10) || 24));
    const subjectType = Math.max(0, parseInt(String(req.query.subjectType || "0"), 10) || 0);
    const source = String(req.query.source || "all").toLowerCase();
    const lang = resolveRequestLang(req);
    const excludeAdult = shouldExcludeAdult(req);
    const strictFilter = String(req.query.strict || "1") !== "0";
    const includeMb = source !== "movielinkbd";
    const includeMlbd = source !== "moviebox";
    if (!q) {
      res.status(400).json({ ok: false, error: "Missing ?q= search keyword." });
      return;
    }
    try {
      const [mbDirect, mlbdRes] = await Promise.all([
        includeMb ? callMovieBoxUpstream("/wefeed-h5api-bff/subject/search", {
          method: "POST",
          body: { keyword: effectiveQ, page, perPage, subjectType },
          requireJwt: true,
          lang,
          cacheKey: `mb:search:v2:${effectiveQ.toLowerCase()}:${page}:${perPage}:${subjectType}`,
          cacheTtlMs: 2 * 6e4
        }) : Promise.resolve(null),
        includeMlbd ? bridge.fetchMlbdCatalog("/", page, effectiveQ).catch(() => ({ items: [], maxPage: 1 })) : Promise.resolve({ items: [], maxPage: 1 })
      ]);
      const mbData = mbDirect?.data || {};
      let mbItems = includeMb && mbDirect?.ok && Array.isArray(mbData.items) ? mbData.items.map((raw) => mapMovieBoxRawSubjectToCard(raw)).filter((c) => c !== null) : [];
      let mlbdItems = includeMlbd ? tagMovieLinkBdCards(mlbdRes.items) : [];
      if (excludeAdult) {
        mbItems = mbItems.filter((c) => !c.isAdult);
        mlbdItems = mlbdItems.filter((c) => !c.isAdult);
      }
      const isSemanticOrAdultQuery = /(?:^|\b)(?:18\+?|adult|erotic|ullu|kooku|altbalaji|fliz|hotshots|hot|sex|porn|softcore|hentai|uncut|midnight|bhabhi|desix|romance|romantic|action|horror|comedy|thriller|anime|drama|hindi|bangla|bengali|korean|tamil|telugu|punjabi|bollywood|hollywood|south)(?:\b|$)/i.test(
        effectiveQ
      );
      if (strictFilter && !isSemanticOrAdultQuery && mbItems.length > 0) {
        const qTokens = normalizeForTitleMatch(effectiveQ).split(" ").filter((t) => t.length >= 2 && !MATCH_STOPWORDS.has(t));
        if (qTokens.length > 0) {
          mbItems = mbItems.filter((c) => {
            const hay = normalizeForTitleMatch(`${c.title} ${c.description || ""} ${c.genre || ""}`);
            return qTokens.some((tok) => hay.includes(tok));
          });
        }
      }
      if (mbItems.length > 1) {
        mbItems = [...mbItems].sort((a, b) => {
          const scoreCard = (c) => {
            let sc = computeTitleMatchScore(effectiveQ, c.title) * 100;
            const isSer = c.typeBadge === "SERIES" || c.typeBadge === "DRAMA" || c.typeBadge === "ANIME";
            if (isSer || c.durationSec && c.durationSec >= 1800) sc += 12;
            else if (!c.durationSec) sc -= 10;
            if (/\[cam\]|\bhdtc\b|\bhdts\b/i.test(c.title)) sc -= 8;
            sc += (parseFloat(c.rating || "7.0") || 7) * 0.5;
            return sc;
          };
          return scoreCard(b) - scoreCard(a);
        });
      }
      if (includeMb && mbItems.length === 0 || includeMlbd && mlbdItems.length === 0) {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-CinePulse-Cache", "skip");
      }
      res.json({
        ok: true,
        separated: true,
        query: q,
        ...effectiveQ !== q ? { normalizedQuery: effectiveQ } : {},
        source,
        page,
        excludeAdult,
        totalAcrossBothSites: mbItems.length + mlbdItems.length,
        moviebox: includeMb ? {
          source: "moviebox",
          total: mbItems.length,
          pager: mbDirect?.ok ? mbData.pager || null : null,
          items: mbItems
        } : null,
        movielinkbd: includeMlbd ? {
          source: "movielinkbd",
          activeMirror: bridge.getActiveMlbdOrigin(),
          total: mlbdItems.length,
          maxPage: mlbdRes.maxPage || 1,
          items: mlbdItems
        } : null
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err?.message || "Search failed" });
    }
  });
  app.get("/api/v1/suggest", async (req, res) => {
    const q = String(req.query.q || req.query.keyword || "").trim();
    const effectiveQ = transliterateV1Query(q);
    const perPage = Math.max(1, Math.min(20, parseInt(String(req.query.perPage || "10"), 10) || 10));
    const source = String(req.query.source || "all").toLowerCase();
    const lang = resolveRequestLang(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const includeMb = source !== "movielinkbd";
    const includeMlbd = source !== "moviebox";
    if (!q) {
      res.status(400).json({ ok: false, error: "Missing ?q= parameter." });
      return;
    }
    const [mbSug, mlbdSug] = await Promise.all([
      includeMb ? callMovieBoxUpstream("/wefeed-h5api-bff/subject/search-suggest", {
        method: "POST",
        body: { keyword: effectiveQ, perPage },
        lang,
        cacheKey: `mb:suggest:${effectiveQ.toLowerCase()}:${perPage}`,
        cacheTtlMs: 3 * 6e4
      }) : Promise.resolve(null),
      includeMlbd ? bridge.fetchMlbdCatalog("/", 1, effectiveQ).then((r) => tagMovieLinkBdCards(r.items).filter((c) => !excludeAdult || !c.isAdult).slice(0, perPage)).catch(() => []) : Promise.resolve([])
    ]);
    const mbSugData = mbSug?.data || {};
    const rawMbSugItems = Array.isArray(mbSugData.items) ? mbSugData.items : [];
    const filteredMbSug = rawMbSugItems.filter((item) => {
      const word = String(item?.word || item?.title || "").trim();
      if (!word) return false;
      if (excludeAdult && ADULT_TEXT_RX.test(word)) return false;
      if (filterForeign && IRRELEVANT_HOT_SEARCH_RX.test(word)) return false;
      if (MUSIC_CLIP_TITLE_RX.test(word)) return false;
      if (filterForeign && Number(item?.type) === 2) return false;
      return true;
    });
    if (filteredMbSug.length === 0 && mlbdSug.length === 0) {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-CinePulse-Cache", "skip");
    }
    res.json({
      ok: true,
      separated: true,
      query: q,
      ...effectiveQ !== q ? { normalizedQuery: effectiveQ } : {},
      lang,
      excludeAdult,
      region: filterForeign ? "south-asia" : "global",
      moviebox: includeMb ? { source: "moviebox", items: filteredMbSug } : null,
      movielinkbd: includeMlbd ? { source: "movielinkbd", items: mlbdSug } : null
    });
  });
  app.get("/api/v1/hot-search", async (req, res) => {
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const r = await callMovieBoxUpstream("/wefeed-h5api-bff/subject/everyone-search", {
      lang,
      region: geoRegion,
      cacheKey: "mb:everyone-search",
      cacheTtlMs: 10 * 6e4
    });
    let payload = r.data;
    if (r.ok && r.data && typeof r.data === "object") {
      const d = r.data;
      if (Array.isArray(d.everyoneSearch)) {
        const cleaned = d.everyoneSearch.filter((item) => {
          const t = String(item?.title || "").trim();
          if (!t) return false;
          if (excludeAdult && ADULT_TEXT_RX.test(t)) return false;
          if (filterForeign && IRRELEVANT_HOT_SEARCH_RX.test(t)) return false;
          return true;
        });
        payload = { ...d, everyoneSearch: cleaned };
      }
    }
    res.setHeader("Cache-Control", "public, max-age=180, stale-while-revalidate=600");
    res.status(r.ok ? 200 : r.status).json({
      ok: r.ok,
      lang,
      excludeAdult,
      region: GEO_REGION_PRESETS[geoRegion].label,
      data: payload
    });
  });
  app.get("/api/v1/trending", async (req, res) => {
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const perPage = Math.max(1, Math.min(40, parseInt(String(req.query.perPage || "28"), 10) || 28));
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const r = await callMovieBoxUpstream(`/wefeed-h5api-bff/subject/trending?page=${page}&perPage=${perPage}`, {
      lang,
      region: geoRegion,
      cacheKey: `mb:trending:${page}:${perPage}`,
      cacheTtlMs: 5 * 6e4
    });
    let payload = r.data;
    if (r.ok && r.data && typeof r.data === "object") {
      const d = r.data;
      if (Array.isArray(d.subjectList)) {
        const filtered = d.subjectList.filter((raw) => {
          const card = mapMovieBoxRawSubjectToCard(raw);
          if (!card) return false;
          if (excludeAdult && card.isAdult) return false;
          if (filterForeign && isIrrelevantForeignCard(card)) return false;
          return true;
        });
        payload = { ...d, subjectList: filtered };
      }
    }
    res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=600");
    res.status(r.ok ? 200 : r.status).json({
      ok: r.ok,
      lang,
      excludeAdult,
      region: GEO_REGION_PRESETS[geoRegion].label,
      data: payload
    });
  });
  app.get("/api/v1/ranking", async (req, res) => {
    const listPreset = String(req.query.list || "").trim().toLowerCase();
    const explicitId = String(req.query.id || "").trim();
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const perPage = Math.max(1, Math.min(40, parseInt(String(req.query.perPage || "20"), 10) || 20));
    const source = String(req.query.source || "moviebox").toLowerCase();
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const includeMb = source !== "movielinkbd";
    const includeMlbd = source === "all" || source === "movielinkbd";
    const filterSpec = !explicitId && listPreset ? MB_RANKING_FILTER_SPECS[listPreset] : void 0;
    const resolvedId = explicitId || (!filterSpec ? MB_RANKING_PRESETS[listPreset] || "872031290915189720" : `filter:${listPreset}`);
    const mlbdRankingPath = filterSpec?.mlbdPath || "/mostwatch/7d";
    const [mbRes, mlbdRes] = await Promise.all([
      includeMb ? filterSpec ? callMovieBoxUpstream("/wefeed-h5api-bff/subject/filter", {
        method: "POST",
        body: { ...filterSpec.body, page, perPage },
        lang,
        region: geoRegion,
        cacheKey: `mb:rank-filter:${listPreset}:${page}:${perPage}`,
        cacheTtlMs: 10 * 6e4
      }) : callMovieBoxUpstream(
        `/wefeed-h5api-bff/ranking-list/content?id=${encodeURIComponent(resolvedId)}&page=${page}&perPage=${perPage}`,
        {
          lang,
          region: geoRegion,
          cacheKey: `mb:ranking:${resolvedId}:${page}:${perPage}`,
          cacheTtlMs: 10 * 6e4
        }
      ) : Promise.resolve(null),
      includeMlbd ? bridge.fetchMlbdCatalog(mlbdRankingPath, page, "").catch(() => ({ items: [], maxPage: 1 })) : Promise.resolve(null)
    ]);
    let mbFormattedData = null;
    if (includeMb && mbRes?.ok && mbRes.data && typeof mbRes.data === "object") {
      const rawObj = mbRes.data;
      const rawArr = Array.isArray(rawObj.subjectList) ? rawObj.subjectList : Array.isArray(rawObj.items) ? rawObj.items : [];
      const filteredRaw = rawArr.filter((entry) => {
        const card = mapMovieBoxRawSubjectToCard(entry);
        if (!card) return false;
        if (excludeAdult && card.isAdult) return false;
        if (filterForeign && isIrrelevantForeignCard(card)) return false;
        return true;
      });
      const mappedCards = filteredRaw.map((entry) => mapMovieBoxRawSubjectToCard(entry)).filter((c) => c !== null);
      mbFormattedData = {
        ...rawObj,
        title: filterSpec?.title || rawObj.title || "Top Ranking",
        subjectList: filteredRaw,
        items: mappedCards,
        pager: rawObj.pager || null
      };
    }
    const mlbdItems = mlbdRes ? tagMovieLinkBdCards(mlbdRes.items).filter((c) => !excludeAdult || !c.isAdult) : [];
    const ok = Boolean(mbRes && mbRes.ok || mlbdRes && mlbdItems.length > 0);
    res.status(ok ? 200 : mbRes?.status || 502).json({
      ok,
      source,
      list: listPreset || (explicitId ? "custom" : "top"),
      id: resolvedId,
      lang,
      excludeAdult,
      presets: Object.keys(MB_RANKING_PRESETS),
      data: includeMb ? mbFormattedData ?? mbRes?.data ?? null : { title: filterSpec?.title || "Most Watched", items: mlbdItems, maxPage: mlbdRes?.maxPage || 1 },
      moviebox: includeMb ? mbFormattedData ?? mbRes?.data ?? null : null,
      movielinkbd: includeMlbd ? {
        source: "movielinkbd",
        activeMirror: bridge.getActiveMlbdOrigin(),
        path: mlbdRankingPath,
        total: mlbdItems.length,
        maxPage: mlbdRes?.maxPage || 1,
        items: mlbdItems
      } : null
    });
  });
  app.get("/api/v1/filter", async (req, res) => {
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const perPage = Math.max(1, Math.min(36, parseInt(String(req.query.perPage || "24"), 10) || 24));
    const channelId = Math.max(1, parseInt(String(req.query.channelId || "1"), 10) || 1);
    const source = String(req.query.source || (req.query.cat ? "all" : "moviebox")).toLowerCase();
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req) && !req.query.country;
    const includeMb = source !== "movielinkbd";
    const includeMlbd = source === "all" || source === "movielinkbd";
    const splitCsv = (val) => {
      if (Array.isArray(val)) return val.flatMap((v) => String(v || "").split(",")).map((s) => s.trim()).filter(Boolean);
      return String(val || "").split(",").map((s) => s.trim()).filter(Boolean);
    };
    const resolvedSort = String(req.query.sort || "Hottest").trim() || "Hottest";
    const body = { page, perPage, channelId, sort: resolvedSort };
    if (req.query.genre) body.genre = String(req.query.genre);
    if (req.query.country) body.country = String(req.query.country);
    if (req.query.year) body.year = String(req.query.year);
    if (req.query.classify) body.classify = String(req.query.classify);
    const mlbdCats = splitCsv(req.query.cat || req.query.category);
    const mlbdGenres = splitCsv(req.query.genre);
    const mlbdLangs = splitCsv(req.query.language || req.query.mlbdLang || (source === "movielinkbd" ? req.query.lang : ""));
    const mlbdYears = splitCsv(req.query.year || req.query.yr);
    const [mbRes, mlbdRes] = await Promise.all([
      includeMb ? callMovieBoxUpstream("/wefeed-h5api-bff/subject/filter", {
        method: "POST",
        body,
        lang,
        region: geoRegion,
        cacheKey: `mb:filter:${JSON.stringify(body)}`,
        cacheTtlMs: 5 * 6e4
      }) : Promise.resolve(null),
      includeMlbd && bridge.fetchMlbdFilter ? bridge.fetchMlbdFilter({
        cats: mlbdCats,
        genres: mlbdGenres,
        langs: mlbdLangs,
        years: mlbdYears,
        page
      }).catch(() => ({ items: [], maxPage: 1, appliedPath: "/filter" })) : Promise.resolve(null)
    ]);
    let filteredMbData = mbRes?.data ?? null;
    if (includeMb && (excludeAdult || filterForeign) && mbRes?.ok && mbRes.data && typeof mbRes.data === "object") {
      const mbObj = mbRes.data;
      const keepRaw = (raw) => {
        if (filterForeign && isIrrelevantRawMovieBoxSubject(raw)) return false;
        const c = mapMovieBoxRawSubjectToCard(raw);
        if (!c) return false;
        if (excludeAdult && c.isAdult) return false;
        if (filterForeign && isIrrelevantForeignCard(c)) return false;
        return true;
      };
      const nextObj = { ...mbObj };
      if (Array.isArray(mbObj.items)) nextObj.items = mbObj.items.filter(keepRaw);
      if (Array.isArray(mbObj.subjectList)) nextObj.subjectList = mbObj.subjectList.filter(keepRaw);
      filteredMbData = nextObj;
    }
    const mlbdItems = mlbdRes ? tagMovieLinkBdCards(mlbdRes.items).filter((c) => !excludeAdult || !c.isAdult) : [];
    const ok = Boolean(mbRes && mbRes.ok || mlbdRes && mlbdItems.length > 0 || includeMlbd);
    res.status(ok ? 200 : mbRes?.status || 502).json({
      ok,
      separated: true,
      source,
      page,
      lang,
      excludeAdult,
      data: includeMb ? filteredMbData : { items: mlbdItems, maxPage: mlbdRes?.maxPage || 1 },
      moviebox: includeMb ? filteredMbData : null,
      movielinkbd: includeMlbd ? {
        source: "movielinkbd",
        activeMirror: bridge.getActiveMlbdOrigin(),
        appliedPath: mlbdRes?.appliedPath || "/filter",
        total: mlbdItems.length,
        maxPage: mlbdRes?.maxPage || 1,
        items: mlbdItems
      } : null
    });
  });
  app.get("/api/v1/filter-options", async (req, res) => {
    const lang = resolveRequestLang(req);
    const r = await callMovieBoxUpstream("/wefeed-h5api-bff/filter", {
      lang,
      cacheKey: "mb:filter-tree",
      cacheTtlMs: 60 * 6e4
    });
    res.status(r.ok ? 200 : r.status).json({
      ok: r.ok,
      lang,
      data: r.data,
      moviebox: r.data,
      movielinkbd: MLBD_FILTER_OPTIONS
    });
  });
  app.get("/api/v1/platform", async (req, res) => {
    const rawPlatform = String(req.query.platform || "Netflix").trim();
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const perPage = Math.max(1, Math.min(6, parseInt(String(req.query.perPage || "6"), 10) || 6));
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const normalizedSlug = rawPlatform.toLowerCase().replace(/[^a-z0-9]/g, "");
    const mlbdOttSlugMap = {
      chorki: "chorki",
      hoichoi: "hoichoi",
      bongo: "bongo",
      bongobd: "bongo",
      deepto: "deepto",
      deeptoplay: "deepto",
      iscreen: "iscreen",
      netflix: "netflix",
      prime: "prime",
      primevideo: "prime",
      amazonprime: "prime",
      jiohotstar: "jiohotstar",
      hotstar: "jiohotstar",
      disneyhotstar: "jiohotstar",
      zee5: "zee5",
      sonyliv: "sonyliv",
      mxplayer: "mxplayer",
      crunchyroll: "crunchyroll",
      disney: "disney",
      disneyplus: "disney",
      hbomax: "hbomax",
      hbo: "hbomax",
      hulu: "hulu",
      paramount: "paramount",
      paramountplus: "paramount",
      viki: "viki"
    };
    const matchedMlbdOtt = mlbdOttSlugMap[normalizedSlug] || "";
    const mbCanonicalPlatformMap = {
      netflix: "Netflix",
      prime: "PrimeVideo",
      primevideo: "PrimeVideo",
      amazonprime: "PrimeVideo",
      disney: "Disney",
      disneyplus: "Disney",
      appletv: "AppleTV",
      appletvplus: "AppleTV",
      viu: "Viu",
      hulu: "Hulu",
      zee5: "Zee5",
      vivamax: "Vivamax",
      hoichoi: "Hoichoi",
      showmax: "Showmax",
      hbo: "HBO",
      hbomax: "HBO"
    };
    const canonicalMbPlatform = mbCanonicalPlatformMap[normalizedSlug] || "";
    const isBanglaRegionalOtt = ["chorki", "bongo", "deepto", "iscreen"].includes(matchedMlbdOtt);
    const isIndianRegionalOtt = ["sonyliv", "mxplayer", "jiohotstar"].includes(matchedMlbdOtt);
    const source = String(req.query.source || "all").toLowerCase();
    const includeMb = source !== "movielinkbd";
    const includeMlbd = source !== "moviebox" && Boolean(matchedMlbdOtt);
    const mbFallbackFilterBody = !canonicalMbPlatform ? isBanglaRegionalOtt ? { page, perPage: Math.max(perPage, 20), channelId: 1, country: "Bangladesh", sort: "Hottest" } : isIndianRegionalOtt ? { page, perPage: Math.max(perPage, 20), channelId: 2, country: "India", sort: "Hottest" } : normalizedSlug === "crunchyroll" ? { page, perPage: Math.max(perPage, 20), channelId: 1006, sort: "Hottest" } : normalizedSlug === "viki" ? { page, perPage: Math.max(perPage, 20), channelId: 2, country: "South Korea", sort: "Hottest" } : { page, perPage: Math.max(perPage, 20), channelId: 2, country: "United States", sort: "Hottest" } : null;
    const effectiveMbPlatform = canonicalMbPlatform || rawPlatform;
    const [mbRes, mlbdRes] = await Promise.all([
      includeMb ? mbFallbackFilterBody ? callMovieBoxUpstream("/wefeed-h5api-bff/subject/filter", {
        method: "POST",
        body: mbFallbackFilterBody,
        lang,
        region: geoRegion,
        cacheKey: `mb:platform-reg:${normalizedSlug || "us"}:${page}:${perPage}`,
        cacheTtlMs: 10 * 6e4
      }) : callMovieBoxUpstream(
        `/wefeed-h5api-bff/platform/play-list?page=${page}&perPage=${perPage}&platform=${encodeURIComponent(effectiveMbPlatform)}`,
        {
          lang,
          region: geoRegion,
          cacheKey: `mb:platform:${effectiveMbPlatform}:${page}:${perPage}`,
          cacheTtlMs: 10 * 6e4
        }
      ) : Promise.resolve(null),
      includeMlbd ? bridge.fetchMlbdCatalog(`/ott/${matchedMlbdOtt}`, page, "").catch(() => ({ items: [], maxPage: 1 })) : Promise.resolve(null)
    ]);
    let filteredMbPlatformData = mbRes?.data ?? null;
    if (includeMb && mbRes?.ok && mbRes.data && typeof mbRes.data === "object") {
      const mbObj = mbRes.data;
      const keepRaw = (raw) => {
        if (filterForeign && isIrrelevantRawMovieBoxSubject(raw)) return false;
        const c = mapMovieBoxRawSubjectToCard(raw);
        if (!c) return false;
        if (excludeAdult && c.isAdult) return false;
        if (filterForeign && isIrrelevantForeignCard(c)) return false;
        return true;
      };
      const nextObj = { ...mbObj };
      if (Array.isArray(mbObj.items)) nextObj.items = mbObj.items.filter(keepRaw);
      if (Array.isArray(mbObj.subjectList)) nextObj.subjectList = mbObj.subjectList.filter(keepRaw);
      if (Array.isArray(mbObj.subjects)) nextObj.subjects = mbObj.subjects.filter(keepRaw);
      if (Array.isArray(mbObj.monthList)) {
        const filteredMonths = mbObj.monthList.map(
          (m) => m && typeof m === "object" && Array.isArray(m.subjects) ? { ...m, subjects: m.subjects.filter(keepRaw) } : m
        );
        nextObj.monthList = filteredMonths;
        if (!Array.isArray(nextObj.items)) {
          const flattened = [];
          const seenIds = /* @__PURE__ */ new Set();
          for (const m of filteredMonths) {
            const subs = Array.isArray(m?.subjects) ? m.subjects : [];
            for (const rawSub of subs) {
              const sid = String(rawSub?.subjectId || "");
              if (sid && seenIds.has(sid)) continue;
              if (sid) seenIds.add(sid);
              flattened.push(rawSub);
            }
          }
          nextObj.items = flattened;
        }
      }
      filteredMbPlatformData = nextObj;
    }
    const mlbdItems = mlbdRes ? tagMovieLinkBdCards(mlbdRes.items).filter((c) => !excludeAdult || !c.isAdult) : [];
    const ok = Boolean(mbRes && mbRes.ok || mlbdRes && mlbdItems.length > 0);
    if (!ok) {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-CinePulse-Cache", "skip");
    }
    res.status(ok ? 200 : mbRes?.status || 502).json({
      ok,
      separated: true,
      source,
      platform: rawPlatform,
      perPage,
      lang,
      availableMlbdOtts: MLBD_OTT_PLATFORMS.map((o) => o.slug),
      data: includeMb && mbRes?.ok ? filteredMbPlatformData : includeMlbd ? { items: mlbdItems, maxPage: mlbdRes?.maxPage || 1 } : filteredMbPlatformData,
      moviebox: includeMb ? filteredMbPlatformData : null,
      movielinkbd: includeMlbd ? {
        source: "movielinkbd",
        activeMirror: bridge.getActiveMlbdOrigin(),
        ottPath: `/ott/${matchedMlbdOtt}`,
        total: mlbdItems.length,
        maxPage: mlbdRes?.maxPage || 1,
        items: mlbdItems
      } : null
    });
  });
  async function resolveTitleToMovieBoxSubject(rawTitle, opts) {
    const clean = (rawTitle || "").trim().slice(0, 120);
    if (!clean) return null;
    const effectiveTitle = transliterateV1Query(clean);
    const excludeAdult = opts?.excludeAdult === true;
    const cacheKey = `mb:title-resolve:v3:${excludeAdult ? "safe" : "all"}:${effectiveTitle.toLowerCase()}`;
    const cached = v1Cache.get(cacheKey);
    if (cached !== void 0) return cached;
    const searchRes = await callMovieBoxUpstream("/wefeed-h5api-bff/subject/search", {
      method: "POST",
      body: { keyword: effectiveTitle, page: 1, perPage: 16, subjectType: 0 },
      requireJwt: true
    });
    const items = Array.isArray(searchRes.data?.items) ? searchRes.data.items : [];
    const cards = items.map((raw) => mapMovieBoxRawSubjectToCard(raw)).filter((c) => {
      if (!c || !c.subjectId) return false;
      if (excludeAdult && c.isAdult) return false;
      return true;
    });
    if (cards.length === 0) {
      v1Cache.set(cacheKey, null, 3 * 6e4);
      return null;
    }
    let best = null;
    for (const card of cards) {
      const baseScore = computeTitleMatchScore(effectiveTitle, card.title);
      if (baseScore < 0.6) continue;
      const isSer = card.typeBadge === "SERIES" || card.typeBadge === "DRAMA" || card.typeBadge === "ANIME";
      let bonus = 0;
      if (isSer || card.durationSec && card.durationSec >= 1800) bonus += 0.1;
      else if (!card.durationSec) bonus -= 0.14;
      if (/\[cam\]|\bhdtc\b|\bhdts\b/i.test(card.title)) bonus -= 0.05;
      const totalScore = baseScore + bonus;
      if (!best || totalScore > best.totalScore) {
        best = { card, totalScore };
      }
    }
    if (!best) {
      v1Cache.set(cacheKey, null, 3 * 6e4);
      return null;
    }
    const picked = best.card;
    const resolved = {
      subjectId: picked.subjectId || "",
      detailPath: picked.detailPath || "movie",
      title: picked.title || effectiveTitle,
      isSeries: picked.typeBadge === "SERIES" || picked.typeBadge === "DRAMA" || picked.typeBadge === "ANIME"
    };
    if (resolved.subjectId) {
      v1Cache.set(cacheKey, resolved, 10 * 6e4);
      return resolved;
    }
    return null;
  }
  async function resolveTitleToMovieLinkBdPath(rawTitle, opts) {
    const clean = (rawTitle || "").trim().slice(0, 120);
    if (!clean) return null;
    const effectiveTitle = transliterateV1Query(clean);
    const excludeAdult = opts?.excludeAdult === true;
    const mlRes = await bridge.fetchMlbdCatalog("/", 1, effectiveTitle).catch(() => ({ items: [], maxPage: 1 }));
    const tagged = tagMovieLinkBdCards(mlRes.items).filter((c) => !excludeAdult || !c.isAdult);
    if (tagged.length === 0) return null;
    const strictHit = findStrictTitleMatch(effectiveTitle, tagged, (c) => c.title, 0.58);
    if (!strictHit || !strictHit.item.path) return null;
    return { path: strictHit.item.path, title: strictHit.item.title };
  }
  app.get("/api/v1/details", async (req, res) => {
    const rawPath = String(req.query.path || req.query.url || "").trim();
    const subjectId = String(req.query.id || req.query.subjectId || "").trim();
    const slug = String(req.query.slug || req.query.detailPath || "movie").trim();
    const titleHint = String(req.query.title || req.query.q || "").trim().slice(0, 120);
    const explicitSource = String(req.query.source || "").trim().toLowerCase();
    const excludeAdult = shouldExcludeAdult(req);
    let targetPath = rawPath;
    if (!targetPath && subjectId) {
      targetPath = `/mb/${subjectId}/${slug}`;
    }
    if (!targetPath && titleHint) {
      if (explicitSource === "movielinkbd") {
        const mlMatch = await resolveTitleToMovieLinkBdPath(titleHint, { excludeAdult });
        if (mlMatch?.path) targetPath = mlMatch.path;
      } else {
        const mbMatch = await resolveTitleToMovieBoxSubject(titleHint, { excludeAdult });
        if (mbMatch?.subjectId) {
          targetPath = `/mb/${mbMatch.subjectId}/${mbMatch.detailPath}`;
        } else if (explicitSource !== "moviebox") {
          const mlMatch = await resolveTitleToMovieLinkBdPath(titleHint, { excludeAdult });
          if (mlMatch?.path) targetPath = mlMatch.path;
        }
      }
      if (!targetPath) {
        res.status(404).json({ ok: false, error: `No title found matching "${titleHint}".` });
        return;
      }
    }
    if (!targetPath) {
      res.status(400).json({
        ok: false,
        error: "Provide ?title=Squid+Game, ?id=<subjectId>, or ?path=/mb/<subjectId>/<slug> or /movie/<mlbd-slug>"
      });
      return;
    }
    const isMovieBoxPath = targetPath.startsWith("/mb/");
    if (explicitSource === "moviebox" && !isMovieBoxPath) {
      res.status(400).json({
        ok: false,
        error: "Source mismatch: source=moviebox requires a /mb/<subjectId>/<slug> path or ?subjectId=."
      });
      return;
    }
    if (explicitSource === "movielinkbd" && isMovieBoxPath) {
      res.status(400).json({
        ok: false,
        error: "Source mismatch: source=movielinkbd cannot load a MovieBox (/mb/...) path."
      });
      return;
    }
    const resolvedSource = isMovieBoxPath ? "moviebox" : "movielinkbd";
    try {
      const detail = isMovieBoxPath ? await bridge.fetchMbDetail(targetPath) : await bridge.fetchMlbdDetail(targetPath, titleHint);
      if (!detail) {
        res.status(404).json({ ok: false, source: resolvedSource, error: "Title details not found." });
        return;
      }
      const apiOrigin = getPublicApiOrigin(req);
      const rawApiKey = String(req.headers["x-api-key"] || req.query.api_key || req.query.apiKey || "").trim();
      const keySuffix = rawApiKey ? `&api_key=${encodeURIComponent(rawApiKey)}` : "";
      const isolatedRelatedSeasons = isMovieBoxPath ? tagMovieBoxCards(detail.relatedSeasons || []) : tagMovieLinkBdCards(detail.relatedSeasons || []);
      const isolatedEpisodes = (detail.episodes || []).map((ep) => {
        const epResolveUrl = !isMovieBoxPath && apiOrigin ? `${apiOrigin}/api/v1/stream?path=${encodeURIComponent(targetPath)}&se=${encodeURIComponent(String(ep.season || 1))}&ep=${encodeURIComponent(String(ep.number || 1))}${keySuffix}` : void 0;
        return {
          ...ep,
          source: resolvedSource,
          ...epResolveUrl ? { streamEndpoint: epResolveUrl } : {},
          sources: mapClientSources(ep.sources || [], apiOrigin, rawApiKey, {
            directOnly: true,
            sourceHint: resolvedSource,
            resolveStreamUrl: epResolveUrl
          })
        };
      });
      const isolatedDetail = {
        ...detail,
        source: resolvedSource,
        episodes: isolatedEpisodes,
        relatedSeasons: isolatedRelatedSeasons,
        downloadButtons: mapClientDownloadButtons(detail.downloadButtons || [], apiOrigin, rawApiKey)
      };
      const seasons = Array.from(
        new Set(isolatedEpisodes.map((e) => e.season).filter((s) => s !== null && s > 0))
      ).sort((a, b) => a - b);
      res.json({
        ok: true,
        separated: true,
        source: resolvedSource,
        totalSeasons: seasons.length || (detail.typeBadge === "SERIES" ? 1 : 0),
        seasons,
        totalEpisodes: isolatedEpisodes.length,
        playbackHeaders: buildStreamPlaybackHeaders("", resolvedSource),
        proxyHeaders: {},
        detail: isolatedDetail
      });
    } catch (err) {
      res.status(500).json({ ok: false, source: resolvedSource, error: err?.message || "Detail fetch failed" });
    }
  });
  app.get("/api/v1/stream", async (req, res) => {
    let subjectId = String(req.query.subjectId || req.query.id || "").trim();
    let detailPath = String(req.query.detailPath || req.query.slug || "movie").trim();
    let rawPathParam = String(req.query.path || "").trim();
    const explicitSource = String(req.query.source || "").trim().toLowerCase();
    const excludeAdult = shouldExcludeAdult(req);
    const hasExplicitSe = req.query.se !== void 0 || req.query.season !== void 0;
    const hasExplicitEp = req.query.ep !== void 0 || req.query.episode !== void 0;
    let se = Math.max(0, parseInt(String(req.query.se || req.query.season || "0"), 10) || 0);
    let ep = Math.max(0, parseInt(String(req.query.ep || req.query.episode || "0"), 10) || 0);
    const titleQuery = String(req.query.title || req.query.q || "").trim().slice(0, 120);
    let title = titleQuery || detailPath;
    const lang = String(req.query.lang || "Original Audio").trim();
    const includeEmbeds = String(req.query.includeEmbeds ?? "1").trim() !== "0";
    const apiOrigin = getPublicApiOrigin(req);
    const rawApiKey = String(req.headers["x-api-key"] || req.query.api_key || req.query.apiKey || "").trim();
    const serveMlbdDirectStream = async (mlbdPath) => {
      const mlbdDetail = await bridge.fetchMlbdDetail(mlbdPath, titleQuery);
      if (!mlbdDetail) {
        res.status(404).json({ ok: false, source: "movielinkbd", error: "MovieLinkBD title not found.", sources: [] });
        return;
      }
      const episodes = mlbdDetail.episodes || [];
      const explicitSeOrEpRequested = hasExplicitSe || hasExplicitEp;
      const exactMatchedEp = se > 0 || ep > 0 ? episodes.find((e) => {
        const sMatch = se <= 0 || (e.season || 1) === se;
        if (!sMatch) return false;
        if (ep <= 0) return true;
        if (e.number === ep) return true;
        if (typeof e.rangeStart === "number" && typeof e.rangeEnd === "number" && ep >= e.rangeStart && ep <= e.rangeEnd) {
          return true;
        }
        return false;
      }) : null;
      if (explicitSeOrEpRequested && (se > 0 || ep > 0) && !exactMatchedEp) {
        res.status(404).json({
          ok: false,
          source: "movielinkbd",
          resolvedTitle: mlbdDetail.title,
          path: mlbdPath,
          season: se,
          episode: ep,
          totalEpisodes: episodes.length,
          availableEpisodes: episodes.slice(0, 50).map((e) => ({
            season: e.season || 1,
            episode: e.number,
            rangeStart: e.rangeStart,
            rangeEnd: e.rangeEnd,
            label: e.label
          })),
          error: `Requested episode S${String(se || 1).padStart(2, "0")}E${String(ep || 0).padStart(2, "0")} not found for "${mlbdDetail.title}".`,
          sources: []
        });
        return;
      }
      const matchedEp = exactMatchedEp || (!explicitSeOrEpRequested ? episodes[0] : null);
      const rawEpSources = matchedEp?.sources || [];
      const resolvedDirectRaw = bridge.resolveMlbdDirectStreams ? await bridge.resolveMlbdDirectStreams(rawEpSources, mlbdPath) : rawEpSources;
      const directSources = mapClientSources(resolvedDirectRaw, apiOrigin, rawApiKey, {
        directOnly: true,
        sourceHint: "movielinkbd"
      });
      const clientDownloads = mapClientDownloadButtons(mlbdDetail.downloadButtons || [], apiOrigin, rawApiKey);
      res.json({
        ok: true,
        source: "movielinkbd",
        mode: "direct-with-cors-206-proxy",
        resolvedTitle: mlbdDetail.title,
        path: mlbdPath,
        season: matchedEp?.season || se,
        episode: matchedEp?.number || ep,
        episodeLabel: matchedEp?.label || null,
        totalEpisodes: episodes.length,
        playbackHeaders: buildStreamPlaybackHeaders("", "movielinkbd"),
        proxyHeaders: {},
        muteIntroSeconds: 7,
        introMuteWindow: { startSec: 0, endSec: 7 },
        directMediaCount: directSources.length,
        directMp4Count: directSources.filter((s) => s.format === "mp4" || s.format === "mkv").length,
        directHlsCount: directSources.filter((s) => s.format === "hls").length,
        sources: directSources.map((s) => ({ ...s, muteIntroSeconds: 7 })),
        downloads: clientDownloads,
        ...directSources.length === 0 ? {
          note: "No direct playable video stream available for this episode/title (only archive/external download links exist)."
        } : {}
      });
    };
    try {
      if (!subjectId && rawPathParam && !rawPathParam.startsWith("/mb/")) {
        await serveMlbdDirectStream(rawPathParam);
        return;
      }
      if (!subjectId && rawPathParam.startsWith("/mb/")) {
        const mbParts = rawPathParam.replace(/^\/mb\//, "").split("/").filter(Boolean);
        if (mbParts[0]) subjectId = mbParts[0];
        if (mbParts[1]) detailPath = mbParts[1];
      }
      if (!subjectId && titleQuery) {
        if (explicitSource === "movielinkbd") {
          const mlMatch = await resolveTitleToMovieLinkBdPath(titleQuery, { excludeAdult });
          if (!mlMatch) {
            res.status(404).json({
              ok: false,
              source: "movielinkbd",
              error: `No matching MovieLinkBD title found for "${titleQuery}".`,
              sources: []
            });
            return;
          }
          await serveMlbdDirectStream(mlMatch.path);
          return;
        }
        const matched = await resolveTitleToMovieBoxSubject(titleQuery, { excludeAdult });
        if (matched) {
          subjectId = matched.subjectId;
          detailPath = matched.detailPath;
          title = matched.title;
          if (matched.isSeries && !hasExplicitSe && !hasExplicitEp) {
            se = 1;
            ep = 1;
          }
        } else if (explicitSource !== "moviebox") {
          const mlMatch = await resolveTitleToMovieLinkBdPath(titleQuery, { excludeAdult });
          if (mlMatch) {
            rawPathParam = mlMatch.path;
            await serveMlbdDirectStream(mlMatch.path);
            return;
          }
          res.status(404).json({
            ok: false,
            error: `No matching title found for "${titleQuery}".`,
            sources: []
          });
          return;
        } else {
          res.status(404).json({
            ok: false,
            source: "moviebox",
            error: `No matching MovieBox title found for "${titleQuery}".`,
            sources: []
          });
          return;
        }
      }
      if (!subjectId) {
        res.status(400).json({
          ok: false,
          error: "Provide ?subjectId=<id>, ?title=Lucifer&se=1&ep=1, or ?path=/movie/..."
        });
        return;
      }
      let resolvedSe = se;
      let resolvedEp = ep;
      let playRes = await bridge.fetchMbPlayStreams(subjectId, detailPath, resolvedSe, resolvedEp, title, lang, "");
      if (playRes.sources.length === 0 && resolvedSe === 0 && resolvedEp === 0) {
        const seriesFallback = await bridge.fetchMbPlayStreams(subjectId, detailPath, 1, 1, title, lang, "");
        if (seriesFallback.sources.length > 0) {
          playRes = seriesFallback;
          resolvedSe = 1;
          resolvedEp = 1;
        }
      } else if (playRes.sources.length === 0 && resolvedSe === 1 && resolvedEp === 1) {
        const movieFallback = await bridge.fetchMbPlayStreams(subjectId, detailPath, 0, 0, title, lang, "");
        if (movieFallback.sources.length > 0) {
          playRes = movieFallback;
          resolvedSe = 0;
          resolvedEp = 0;
        }
      }
      if (playRes.sources.length === 0) {
        res.status(404).json({
          ok: false,
          source: "moviebox",
          resolvedTitle: title,
          subjectId,
          detailPath,
          season: resolvedSe,
          episode: resolvedEp,
          error: `Requested stream (S${String(resolvedSe).padStart(2, "0")}E${String(resolvedEp).padStart(2, "0")}) not found for "${title}".`,
          sources: []
        });
        return;
      }
      const clientDirectSources = mapClientSources(playRes.sources, apiOrigin, rawApiKey, {
        directOnly: true,
        sourceHint: "moviebox"
      });
      const clientDownloads = mapClientDownloadButtons(playRes.buttons, apiOrigin, rawApiKey);
      let adFreeEmbeds = [];
      let imdbId = null;
      let tmdbId = null;
      if (includeEmbeds) {
        const isSeriesItem = resolvedSe > 0;
        imdbId = await Promise.race([
          bridge.resolveImdbId(title, "", isSeriesItem),
          new Promise((r) => setTimeout(() => r(""), 1400))
        ]) || null;
        if (imdbId && bridge.resolveTmdbId) {
          tmdbId = await Promise.race([
            bridge.resolveTmdbId(imdbId, isSeriesItem),
            new Promise((r) => setTimeout(() => r(""), 1400))
          ]) || null;
        }
        if ((imdbId || tmdbId) && bridge.buildAdFreeEmbeds) {
          adFreeEmbeds = bridge.buildAdFreeEmbeds(imdbId || "", tmdbId || "", resolvedSe, resolvedEp);
        }
      }
      const defaultPlaybackHeaders = buildStreamPlaybackHeaders("", "moviebox");
      res.json({
        ok: true,
        source: "moviebox",
        mode: adFreeEmbeds.length > 0 ? "direct-apk-with-adfree-web-embeds" : "direct-with-cors-206-proxy",
        resolvedTitle: title,
        subjectId,
        detailPath,
        streamId: playRes.streamId || null,
        season: resolvedSe,
        episode: resolvedEp,
        imdbId,
        tmdbId,
        playbackHeaders: defaultPlaybackHeaders,
        proxyHeaders: {},
        muteIntroSeconds: 0,
        introMuteWindow: null,
        directMediaCount: clientDirectSources.length,
        directMp4Count: clientDirectSources.filter((s) => s.format === "mp4").length,
        directHlsCount: clientDirectSources.filter((s) => s.format === "hls").length,
        sources: clientDirectSources,
        downloads: clientDownloads,
        ...includeEmbeds ? { embeds: adFreeEmbeds } : {}
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err?.message || "Stream resolution failed" });
    }
  });
  app.get("/api/v1/captions", async (req, res) => {
    const subjectId = String(req.query.subjectId || req.query.id || "").trim();
    let streamId = String(req.query.streamId || req.query.stream_id || "").trim();
    const detailPath = String(req.query.detailPath || req.query.slug || "movie").trim();
    const se = Math.max(0, parseInt(String(req.query.se || req.query.season || "0"), 10) || 0);
    const ep = Math.max(0, parseInt(String(req.query.ep || req.query.episode || "0"), 10) || 0);
    if (!subjectId) {
      res.status(400).json({ ok: false, error: "Provide ?subjectId=<id>&streamId=<streamId> (or ?subjectId=<id>&se=1&ep=1)." });
      return;
    }
    if (!streamId) {
      try {
        let playRes = await bridge.fetchMbPlayStreams(subjectId, detailPath, se, ep, detailPath, "Original Audio", "");
        if (!playRes.streamId && se === 0 && ep === 0) {
          playRes = await bridge.fetchMbPlayStreams(subjectId, detailPath, 1, 1, detailPath, "Original Audio", "");
        }
        streamId = playRes.streamId || "";
      } catch {
      }
    }
    if (!streamId) {
      res.status(400).json({ ok: false, error: "Could not resolve streamId. Pass ?subjectId=<id>&streamId=<streamId>." });
      return;
    }
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/subject/caption?format=MP4&id=${encodeURIComponent(streamId)}&subjectId=${encodeURIComponent(subjectId)}&detailPath=${encodeURIComponent(detailPath)}`,
      {
        referer: `${MB_CLASSIC_WEB}/movies/${encodeURIComponent(detailPath)}?id=${encodeURIComponent(subjectId)}`,
        cacheKey: `mb:cap:${subjectId}:${streamId}`,
        cacheTtlMs: 20 * 6e4
      }
    );
    const apiOrigin = getPublicApiOrigin(req);
    const rawApiKey = String(req.headers["x-api-key"] || req.query.api_key || req.query.apiKey || "").trim();
    const keySuffix = rawApiKey ? `&api_key=${encodeURIComponent(rawApiKey)}` : "";
    const rawCaptions = Array.isArray(r.data?.captions) ? r.data.captions : [];
    const captions = rawCaptions.map((c) => {
      const directUrl = String(c.url || "").trim();
      if (!directUrl || !/^https?:\/\//i.test(directUrl)) return null;
      const cfSubProxy = isCloudflareEdgeEnabled() ? buildCloudflareEdgeUrl(directUrl, { kind: "sub" }) : null;
      const cfVttProxy = isCloudflareEdgeEnabled() ? buildCloudflareEdgeUrl(directUrl, { kind: "sub", format: "vtt" }) : null;
      const tok = !cfSubProxy && bridge.encodeGatewayUrl ? bridge.encodeGatewayUrl(directUrl) : "";
      const proxyUrl = cfSubProxy ? cfSubProxy : tok && apiOrigin ? `${apiOrigin}/api/mb-subtitle-srt?t=${encodeURIComponent(tok)}${keySuffix}` : directUrl;
      const vttUrl = cfVttProxy ? cfVttProxy : tok && apiOrigin ? `${apiOrigin}/api/mb-subtitle-srt?t=${encodeURIComponent(tok)}&format=vtt${keySuffix}` : directUrl;
      return {
        id: String(c.id || ""),
        lang: String(c.lan || c.lang || "en"),
        label: String(c.lanName || c.label || c.lan || "Subtitle"),
        url: directUrl,
        proxyUrl,
        vttUrl,
        size: Number(c.size || 0) || 0
      };
    }).filter(Boolean);
    res.status(r.ok ? 200 : r.status).json({
      ok: r.ok,
      subjectId,
      streamId,
      totalCaptions: captions.length,
      captions,
      data: r.data
    });
  });
  app.get("/api/v1/related", async (req, res) => {
    const subjectId = String(req.query.subjectId || req.query.id || "").trim();
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const perPage = Math.max(1, Math.min(30, parseInt(String(req.query.perPage || "18"), 10) || 18));
    if (!subjectId) {
      res.status(400).json({ ok: false, error: "Missing ?subjectId= parameter." });
      return;
    }
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/subject/detail-rec?subjectId=${encodeURIComponent(subjectId)}&page=${page}&perPage=${perPage}`,
      {
        cacheKey: `mb:rec:${subjectId}:${page}:${perPage}`,
        cacheTtlMs: 15 * 6e4
      }
    );
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });
  app.get("/api/v1/comments", async (req, res) => {
    const subjectId = String(req.query.subjectId || req.query.id || "").trim();
    const page = Math.max(0, parseInt(String(req.query.page || "0"), 10) || 0);
    const perPage = Math.max(1, Math.min(30, parseInt(String(req.query.perPage || "20"), 10) || 20));
    if (!subjectId) {
      res.status(400).json({ ok: false, error: "Missing ?subjectId= parameter." });
      return;
    }
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/post/list/subject?id=${encodeURIComponent(subjectId)}&page=${page}&perPage=${perPage}`,
      {
        cacheKey: `mb:comments:${subjectId}:${page}:${perPage}`,
        cacheTtlMs: 5 * 6e4
      }
    );
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });
  app.get("/api/v1/staff", async (req, res) => {
    const staffId = String(req.query.staffId || req.query.id || "").trim();
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const perPage = Math.max(1, Math.min(36, parseInt(String(req.query.perPage || "24"), 10) || 24));
    if (!staffId) {
      res.status(400).json({ ok: false, error: "Missing ?staffId= parameter." });
      return;
    }
    const [listRes, infoRes] = await Promise.all([
      callMovieBoxUpstream(
        `/wefeed-h5api-bff/staff/subject-list?perPage=${perPage}&page=${page}&staffId=${encodeURIComponent(staffId)}`,
        { cacheKey: `mb:staff:list:${staffId}:${page}:${perPage}`, cacheTtlMs: 30 * 6e4 }
      ),
      callMovieBoxUpstream(
        `/wefeed-h5api-bff/staff/staff-related?staffId=${encodeURIComponent(staffId)}`,
        { cacheKey: `mb:staff:info:${staffId}`, cacheTtlMs: 30 * 6e4 }
      )
    ]);
    res.json({ ok: listRes.ok || infoRes.ok, staffId, works: listRes.data, related: infoRes.data });
  });
  app.get("/api/v1/upcoming", async (req, res) => {
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const perPage = Math.max(1, Math.min(36, parseInt(String(req.query.perPage || "24"), 10) || 24));
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/upcoming-subject-list?page=${page}&perPage=${perPage}`,
      { lang, region: geoRegion, cacheKey: `mb:upcoming:${page}:${perPage}`, cacheTtlMs: 20 * 6e4 }
    );
    let payload = r.data;
    if (r.ok && (excludeAdult || filterForeign) && r.data && typeof r.data === "object") {
      const obj = r.data;
      const keepRaw = (raw) => {
        if (filterForeign && isIrrelevantRawMovieBoxSubject(raw)) return false;
        const c = mapMovieBoxRawSubjectToCard(raw);
        if (!c) return false;
        if (excludeAdult && c.isAdult) return false;
        if (filterForeign && isIrrelevantForeignCard(c)) return false;
        return true;
      };
      const nextObj = { ...obj };
      if (Array.isArray(obj.items)) nextObj.items = obj.items.filter(keepRaw);
      if (Array.isArray(obj.subjectList)) nextObj.subjectList = obj.subjectList.filter(keepRaw);
      if (Array.isArray(obj.subjects)) nextObj.subjects = obj.subjects.filter(keepRaw);
      payload = nextObj;
    }
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, lang, data: payload });
  });
  app.get("/api/v1/bottom-tabs", async (_req, res) => {
    const r = await callMovieBoxUpstream("/wefeed-h5api-bff/tab/get-bottom-tab-list", {
      cacheKey: "mb:bottom-tabs",
      cacheTtlMs: 60 * 6e4
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });
  app.get("/api/v1/sports/matches", async (_req, res) => {
    const r = await callMovieBoxUpstream("/wefeed-h5api-bff/live/match-list-v5", {
      sports: true,
      cacheKey: "mb:sports:matches",
      cacheTtlMs: 6e4
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });
  app.get("/api/v1/sports/leagues", async (_req, res) => {
    const r = await callMovieBoxUpstream("/wefeed-h5api-bff/live/league-tab", {
      sports: true,
      cacheKey: "mb:sports:leagues",
      cacheTtlMs: 10 * 6e4
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });
  app.get("/api/v1/app-info", async (_req, res) => {
    const r = await callMovieBoxUpstream("/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox", {
      cacheKey: "mb:app-pkgs",
      cacheTtlMs: 30 * 6e4
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });
  app.get("/api/v1/updates-24h", async (req, res) => {
    const source = String(req.query.source || "all").toLowerCase();
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const includeMb = source !== "movielinkbd";
    const includeMlbd = source !== "moviebox";
    try {
      const [mlbdRes, mbRes] = await Promise.all([
        includeMlbd ? bridge.fetchMlbdCatalog("/", 1, "").catch(() => ({ items: [], maxPage: 1 })) : Promise.resolve({ items: [], maxPage: 1 }),
        includeMb ? bridge.fetchMbCatalog("/new-releases", 1, "").catch(() => ({ items: [], maxPage: 1 })) : Promise.resolve({ items: [], maxPage: 1 })
      ]);
      const mlbdItems = includeMlbd ? tagMovieLinkBdCards(mlbdRes.items).filter((c) => !excludeAdult || !c.isAdult) : [];
      const mbItems = includeMb ? tagMovieBoxCards(mbRes.items).filter(
        (c) => (!excludeAdult || !c.isAdult) && (!filterForeign || !isIrrelevantForeignCard(c))
      ) : [];
      res.json({
        ok: true,
        separated: true,
        source,
        excludeAdult,
        moviebox: includeMb ? {
          source: "moviebox",
          total: mbItems.length,
          items: mbItems
        } : null,
        movielinkbd: includeMlbd ? {
          source: "movielinkbd",
          activeMirror: bridge.getActiveMlbdOrigin(),
          total: mlbdItems.length,
          items: mlbdItems
        } : null
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err?.message || "24h updates fetch failed" });
    }
  });
  app.get("/api/v1/reels", async (req, res) => {
    const type = String(req.query.type || "all").trim().toLowerCase();
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const perPage = Math.max(1, Math.min(30, parseInt(String(req.query.perPage || "20"), 10) || 20));
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const wantTrailers = type !== "shorttv";
    const wantShortTv = type !== "trailers";
    const reelApiOrigin = getPublicApiOrigin(req);
    const reelRawApiKey = String(req.headers["x-api-key"] || req.query.api_key || req.query.apiKey || "").trim();
    const toReelItem = (raw, reelType) => {
      if (!raw || typeof raw !== "object") return null;
      if (filterForeign && isIrrelevantRawMovieBoxSubject(raw)) return null;
      const s = raw;
      const subjectId = String(s.subjectId || "").trim();
      const title = String(s.title || "").trim();
      if (!subjectId || !title) return null;
      if (excludeAdult && detectAdultContent({
        isPornographic: s.isPornographic,
        title,
        genre: String(s.genre || ""),
        description: String(s.description || "")
      })) {
        return null;
      }
      const detailPath = String(s.detailPath || "movie").trim();
      const coverObj = s.cover && typeof s.cover === "object" ? s.cover : {};
      const stillsObj = s.stills && typeof s.stills === "object" ? s.stills : {};
      const trailerObj = s.trailer && typeof s.trailer === "object" ? s.trailer : {};
      const vidObj = trailerObj.videoAddress && typeof trailerObj.videoAddress === "object" ? trailerObj.videoAddress : {};
      const trailerCoverObj = trailerObj.cover && typeof trailerObj.cover === "object" ? trailerObj.cover : {};
      const videoUrlRaw = String(vidObj.url || "").trim();
      const videoUrl = /^https?:\/\//i.test(videoUrlRaw) ? videoUrlRaw : null;
      if (reelType === "trailer" && !videoUrl) return null;
      const resolvedVideo = videoUrl ? toClientPlayableUrl(videoUrl, reelApiOrigin, reelRawApiKey) : null;
      const subjectType = Number(s.subjectType || 1);
      const isSeries = subjectType === 2 || subjectType === 7;
      const se = isSeries ? 1 : 0;
      const ep = isSeries ? 1 : 0;
      const releaseDate = String(s.releaseDate || "").trim();
      const yearMatch = releaseDate.match(/\b(19|20)\d{2}\b/);
      const genreStr = String(s.genre || "").trim();
      const genres = genreStr ? genreStr.split(",").map((g) => g.trim()).filter(Boolean) : [];
      const poster = String(coverObj.url || "").trim();
      const thumbnail = String(trailerCoverObj.url || stillsObj.url || poster).trim();
      return {
        id: subjectId,
        subjectId,
        detailPath,
        source: "moviebox",
        reelType,
        title,
        description: String(s.description || "").trim(),
        poster,
        thumbnail,
        rating: String(s.imdbRatingValue || "").trim(),
        year: yearMatch ? yearMatch[0] : "",
        genres,
        typeBadge: reelType === "shorttv" ? "SHORTTV" : isSeries ? "SERIES" : "MOVIE",
        videoUrl,
        proxyUrl: resolvedVideo?.proxyUrl || null,
        headers: videoUrl ? buildStreamPlaybackHeaders(videoUrl, "moviebox") : {},
        proxyHeaders: {},
        durationSec: Number(vidObj.duration || s.duration || 0) || 0,
        width: Number(vidObj.width || coverObj.width || 0) || 0,
        height: Number(vidObj.height || coverObj.height || 0) || 0,
        detailsEndpoint: `/api/v1/details?id=${encodeURIComponent(subjectId)}&slug=${encodeURIComponent(detailPath)}`,
        streamEndpoint: `/api/v1/stream?subjectId=${encodeURIComponent(subjectId)}&detailPath=${encodeURIComponent(detailPath)}&se=${se}&ep=${ep}`
      };
    };
    try {
      const [trendRes, movieFilterRes, seriesFilterRes, shortTvRes] = await Promise.all([
        wantTrailers ? callMovieBoxUpstream(`/wefeed-h5api-bff/subject/trending?page=${page}&perPage=${Math.max(24, perPage)}`, {
          lang,
          region: geoRegion,
          cacheKey: `mb:reels:trend:${page}:${perPage}`,
          cacheTtlMs: 5 * 6e4
        }) : Promise.resolve(null),
        wantTrailers ? callMovieBoxUpstream("/wefeed-h5api-bff/subject/filter", {
          method: "POST",
          body: { page, perPage: 24, channelId: 1, sort: "Hottest" },
          lang,
          region: geoRegion,
          cacheKey: `mb:reels:mv:${page}`,
          cacheTtlMs: 5 * 6e4
        }) : Promise.resolve(null),
        wantTrailers ? callMovieBoxUpstream("/wefeed-h5api-bff/subject/filter", {
          method: "POST",
          body: { page, perPage: 24, channelId: 2, sort: "Hottest" },
          lang,
          region: geoRegion,
          cacheKey: `mb:reels:tv:${page}`,
          cacheTtlMs: 5 * 6e4
        }) : Promise.resolve(null),
        wantShortTv ? callMovieBoxUpstream("/wefeed-h5api-bff/subject/filter", {
          method: "POST",
          body: { page, perPage, channelId: 7, sort: "Hottest" },
          lang,
          region: geoRegion,
          cacheKey: `mb:reels:shorttv:${page}:${perPage}`,
          cacheTtlMs: 5 * 6e4
        }) : Promise.resolve(null)
      ]);
      const seenTrailerIds = /* @__PURE__ */ new Set();
      const trailerReels = [];
      if (wantTrailers) {
        const trendData = trendRes?.data || {};
        const mvData = movieFilterRes?.data || {};
        const tvData = seriesFilterRes?.data || {};
        const combinedRaw = [
          ...Array.isArray(trendData.subjectList) ? trendData.subjectList : [],
          ...Array.isArray(mvData.items) ? mvData.items : [],
          ...Array.isArray(tvData.items) ? tvData.items : []
        ];
        for (const raw of combinedRaw) {
          const mapped = toReelItem(raw, "trailer");
          if (!mapped || seenTrailerIds.has(mapped.subjectId)) continue;
          seenTrailerIds.add(mapped.subjectId);
          trailerReels.push(mapped);
          if (trailerReels.length >= perPage) break;
        }
      }
      const seenShortIds = /* @__PURE__ */ new Set();
      const shortTvReels = [];
      if (wantShortTv) {
        const stData = shortTvRes?.data || {};
        const rawShorts = Array.isArray(stData.items) ? stData.items : [];
        for (const raw of rawShorts) {
          const mapped = toReelItem(raw, "shorttv");
          if (!mapped || seenShortIds.has(mapped.subjectId)) continue;
          seenShortIds.add(mapped.subjectId);
          shortTvReels.push(mapped);
          if (shortTvReels.length >= perPage) break;
        }
      }
      const primaryItems = type === "shorttv" ? shortTvReels : type === "trailers" ? trailerReels : trailerReels.length > 0 ? trailerReels : shortTvReels;
      res.json({
        ok: true,
        source: "moviebox",
        type,
        page,
        perPage,
        lang,
        total: primaryItems.length,
        items: primaryItems,
        trailers: wantTrailers ? {
          total: trailerReels.length,
          directPlayableMp4: true,
          items: trailerReels
        } : null,
        shorttv: wantShortTv ? {
          total: shortTvReels.length,
          note: "Call item.streamEndpoint on active swipe card to fetch direct HD MP4 stream.",
          items: shortTvReels
        } : null
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err?.message || "Reels feed fetch failed" });
    }
  });
  const prewarmUnifiedV1Caches = () => {
    void ensureMovieBoxJwt(false).catch(() => {
    });
    void callMovieBoxUpstream("/wefeed-h5api-bff/home?host=movie-box.co", {
      cacheKey: "mb:home",
      cacheTtlMs: 4 * 6e4,
      lang: "en",
      region: "bd"
    }).catch(() => {
    });
    void callMovieBoxUpstream("/wefeed-h5api-bff/subject/trending?page=1&perPage=24", {
      cacheKey: "mb:trending:1:24",
      cacheTtlMs: 5 * 6e4,
      lang: "en",
      region: "bd"
    }).catch(() => {
    });
    void callMovieBoxUpstream("/wefeed-h5api-bff/subject/everyone-search", {
      cacheKey: "mb:everyone-search",
      cacheTtlMs: 10 * 6e4,
      lang: "en",
      region: "bd"
    }).catch(() => {
    });
    void fetchMlbdHubs().catch(() => {
    });
  };
  if (!process.env.VERCEL) {
    setTimeout(prewarmUnifiedV1Caches, 400).unref();
    setInterval(prewarmUnifiedV1Caches, 4 * 6e4).unref();
  }
  return {
    getLiveHealthSummary: async () => {
      const [mlbdOrigin, mbRes, sportRes] = await Promise.all([
        bridge.discoverMlbdOrigin(true),
        callMovieBoxUpstream("/wefeed-h5api-bff/subject/trending?page=1&perPage=2"),
        callMovieBoxUpstream("/wefeed-h5api-bff/live/league-tab", { sports: true })
      ]);
      return [
        "\u{1FA7A} <b>CinePulse Upstream Health</b>",
        `\u2022 MovieBox API: ${mbRes.ok ? "\u{1F7E2} Online" : "\u{1F534} Error"} (${mbRes.host})`,
        `\u2022 MovieBox Sports: ${sportRes.ok ? "\u{1F7E2} Online" : "\u{1F534} Error"}`,
        `\u2022 MovieLinkBD Mirror: \u{1F7E2} <code>${mlbdOrigin}</code>`,
        `\u2022 RAM Cache Entries: ${v1Cache.size()}`
      ].join("\n");
    }
  };
}

// server/telegramAdminBot.ts
import crypto4 from "crypto";
function stripWrappingQuotes(raw) {
  return raw.trim().replace(/^["']+|["']+$/g, "").trim();
}
function stripStylesFromMarkup(markup) {
  return {
    inline_keyboard: markup.inline_keyboard.map(
      (row) => row.map(({ style: _omit, ...rest }) => rest)
    )
  };
}
var KEYS_PER_PAGE = 6;
function attachTelegramAdminBot(app, keyStore, hooks) {
  const rawToken = stripWrappingQuotes(process.env.TELEGRAM_BOT_TOKEN || "");
  const token = rawToken.replace(/^bot(?=\d+:)/i, "");
  const rawAdminEntries = stripWrappingQuotes(process.env.TELEGRAM_ADMIN_IDS || "").split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
  const invalidAdminEntries = rawAdminEntries.filter((s) => !/^\d+$/.test(s));
  const adminIds = new Set(rawAdminEntries.filter((s) => /^\d+$/.test(s)));
  if (invalidAdminEntries.length > 0) {
    console.warn(
      `[TelegramBot] Ignored non-numeric TELEGRAM_ADMIN_IDS entries (${invalidAdminEntries.length}). Use numeric Telegram user IDs (e.g. from @userinfobot), not @usernames.`
    );
  }
  const rawWebhookSecret = stripWrappingQuotes(process.env.TELEGRAM_WEBHOOK_SECRET || "");
  const effectiveWebhookSecret = rawWebhookSecret ? /^[A-Za-z0-9_-]{1,256}$/.test(rawWebhookSecret) ? rawWebhookSecret : crypto4.createHash("sha256").update(rawWebhookSecret).digest("base64url") : "";
  const hfSpaceUrl = process.env.SPACE_HOST ? `https://${stripWrappingQuotes(process.env.SPACE_HOST).replace(/^https?:\/\//i, "").replace(/\/+$/, "")}` : "";
  const vercelHost = stripWrappingQuotes(
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || ""
  ).replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  const vercelUrl = vercelHost ? `https://${vercelHost}` : "";
  const externalUrl = stripWrappingQuotes(
    process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || hfSpaceUrl || vercelUrl || ""
  ).replace(/\/+$/, "");
  const status = {
    configured: Boolean(token),
    mode: !token ? "disabled" : externalUrl.startsWith("https://") ? "webhook" : "polling",
    botUsername: null,
    adminCount: adminIds.size,
    webhookUrl: token && externalUrl.startsWith("https://") ? `${externalUrl}/api/telegram/webhook` : null,
    webhookSecretEnabled: Boolean(effectiveWebhookSecret),
    lastSyncOk: false,
    lastSyncAt: null,
    lastError: null,
    updatesHandled: 0
  };
  const pendingWizards = /* @__PURE__ */ new Map();
  const recentRawKeys = /* @__PURE__ */ new Map();
  let started = false;
  function cacheRecentRawKey(keyId, rawKey) {
    const now = Date.now();
    for (const [id, entry] of recentRawKeys) {
      if (entry.expiresAt <= now) recentRawKeys.delete(id);
    }
    recentRawKeys.set(keyId, { rawKey, expiresAt: now + 15 * 6e4 });
  }
  function getRecentRawKey(keyId) {
    const hit = recentRawKeys.get(keyId);
    if (!hit) return null;
    if (hit.expiresAt <= Date.now()) {
      recentRawKeys.delete(keyId);
      return null;
    }
    return hit.rawKey;
  }
  async function callTelegramApi(method, body, timeoutMs = 1e4) {
    if (!token) {
      return { ok: false, status: 0, description: "TELEGRAM_BOT_TOKEN not configured" };
    }
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: body ? "POST" : "GET",
        headers: body ? { "Content-Type": "application/json" } : void 0,
        body: body ? JSON.stringify(body) : void 0,
        signal: AbortSignal.timeout(timeoutMs)
      });
      const json = await res.json().catch(() => ({}));
      return {
        ok: Boolean(res.ok && json.ok),
        status: res.status,
        result: json.result,
        description: json.description || (res.ok ? void 0 : `HTTP ${res.status}`)
      };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        description: err?.message || "Network error"
      };
    }
  }
  async function sendTelegramMessage(chatId, text, replyMarkup) {
    if (!token) return;
    const payload = {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      ...replyMarkup ? { reply_markup: replyMarkup } : {}
    };
    let resp = await callTelegramApi("sendMessage", payload, 8e3);
    if (!resp.ok && replyMarkup && resp.status === 400 && /style/i.test(resp.description || "")) {
      resp = await callTelegramApi(
        "sendMessage",
        { ...payload, reply_markup: stripStylesFromMarkup(replyMarkup) },
        8e3
      );
    }
    if (!resp.ok) {
      console.warn(`[TelegramBot] sendMessage failed: ${resp.description || "unknown error"}`);
    }
  }
  async function editTelegramMessage(chatId, messageId, text, replyMarkup) {
    if (!token) return;
    const payload = {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      ...replyMarkup ? { reply_markup: replyMarkup } : {}
    };
    let resp = await callTelegramApi("editMessageText", payload, 8e3);
    if (!resp.ok && replyMarkup && resp.status === 400 && /style/i.test(resp.description || "")) {
      resp = await callTelegramApi(
        "editMessageText",
        { ...payload, reply_markup: stripStylesFromMarkup(replyMarkup) },
        8e3
      );
    }
    if (!resp.ok) {
      const desc = resp.description || "";
      if (/message is not modified/i.test(desc)) return;
      await sendTelegramMessage(chatId, text, replyMarkup);
    }
  }
  async function answerCallback(callbackQueryId, text, showAlert = false) {
    if (!token) return;
    await callTelegramApi(
      "answerCallbackQuery",
      {
        callback_query_id: callbackQueryId,
        ...text ? { text: text.slice(0, 180) } : {},
        ...showAlert ? { show_alert: true } : {}
      },
      6e3
    );
  }
  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function formatExpiry(exp) {
    if (exp === null) return "Lifetime";
    const diffMs = exp - Date.now();
    const dateStr = new Date(exp).toISOString().replace("T", " ").slice(0, 16) + " UTC";
    if (diffMs <= 0) return `${dateStr} (EXPIRED)`;
    const totalMins = Math.ceil(diffMs / 6e4);
    if (totalMins < 60) return `${dateStr} (${totalMins}m left)`;
    const totalHours = Math.floor(totalMins / 60);
    const remMins = totalMins % 60;
    if (totalHours < 48) {
      return `${dateStr} (${totalHours}h${remMins > 0 ? ` ${remMins}m` : ""} left)`;
    }
    const diffDays = Math.ceil(diffMs / 864e5);
    return `${new Date(exp).toISOString().slice(0, 10)} (${diffDays}d left)`;
  }
  function formatShortExpiry(exp) {
    if (exp === null) return "Life";
    const diffMs = exp - Date.now();
    if (diffMs <= 0) return "EXP";
    const totalMins = Math.ceil(diffMs / 6e4);
    if (totalMins < 60) return `${totalMins}m`;
    const totalHours = Math.ceil(diffMs / 36e5);
    if (totalHours < 48) return `${totalHours}h`;
    const diffDays = Math.ceil(diffMs / 864e5);
    return `${diffDays}d`;
  }
  function parseOptionalLock(lockRaw) {
    const allowedDomains = [];
    const allowedPackages = [];
    const clean = (lockRaw || "").trim();
    if (!clean || /^[\[<].*[\]>]$/.test(clean)) return { allowedDomains, allowedPackages };
    if (clean.startsWith("pkg:")) {
      allowedPackages.push(clean.slice(4));
    } else if (/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/i.test(clean) && !/\.(com|net|org|io|app|xyz|co|in|bd|dev|pages\.dev|vercel\.app)$/i.test(clean)) {
      allowedPackages.push(clean);
    } else {
      allowedDomains.push(clean);
    }
    return { allowedDomains, allowedPackages };
  }
  function getBaseUrl() {
    const cfEdge = stripWrappingQuotes(process.env.CLOUDFLARE_WORKER_URL || "").replace(/\/+$/, "");
    if (cfEdge.startsWith("https://") || cfEdge.startsWith("http://")) {
      return cfEdge;
    }
    return externalUrl || "https://YOUR-API-DOMAIN";
  }
  function buildMainMenuView() {
    const st = keyStore.getStats();
    const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
    const text = [
      "\u{1F3AC} <b>CinePulse API Control Panel</b>",
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      `\u{1F7E2} Active Keys: <b>${st.activeKeys}</b> / ${st.totalKeys}   \u2022   \u26D4 Paused: <b>${st.pausedOrRevokedKeys}</b>`,
      `\u26A1 Total API Hits: <b>${st.totalHits.toLocaleString()}</b>`,
      `\u{1F4BE} DB: <b>${(st.storageBytes / 1024).toFixed(2)} KB</b>   \u2022   \u{1F9E0} RAM: <b>${memMb} MB</b>`,
      "",
      "\u{1F447} <i>\u09AF\u09C7\u0995\u09CB\u09A8\u09CB \u09AC\u09BE\u099F\u09A8\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C7 \u0995\u09A8\u09CD\u099F\u09CD\u09B0\u09CB\u09B2 \u0995\u09B0\u09C1\u09A8:</i>"
    ].join("\n");
    const rows = [
      [
        {
          text: "\u26A1 Instant 1h Demo",
          callback_data: "nk:instant:trial1h",
          style: "success"
        },
        {
          text: "\u23F1\uFE0F Instant 24h Trial",
          callback_data: "nk:instant:trial24h",
          style: "success"
        }
      ],
      [
        {
          text: "\u2795 Create Custom Key (All Plans)",
          callback_data: "menu:newkey",
          style: "primary"
        }
      ],
      [
        {
          text: "\u{1F511} All API Keys",
          callback_data: "menu:keys:0",
          style: "success"
        },
        {
          text: "\u26D4 Ban / Delete Key",
          callback_data: "menu:manage:0",
          style: "danger"
        }
      ],
      [
        {
          text: "\u23F3 Expiring Soon (24h)",
          callback_data: "menu:expiring",
          style: "primary"
        },
        {
          text: "\u{1F9F9} Clean Expired",
          callback_data: "menu:cleanexpired",
          style: "danger"
        }
      ],
      [
        {
          text: "\u{1F4CA} Server Stats",
          callback_data: "menu:stats",
          style: "success"
        },
        {
          text: "\u{1FA7A} Live Health",
          callback_data: "menu:health",
          style: "primary"
        }
      ],
      [
        {
          text: "\u{1F4E1} All 25 API Endpoints",
          callback_data: "ep:cat:core",
          style: "primary"
        },
        ...externalUrl.startsWith("https://") ? [
          {
            text: "\u{1F9EA} Live Tester Portal",
            url: `${externalUrl}/tester`,
            style: "success"
          }
        ] : []
      ],
      [
        ...externalUrl.startsWith("https://") ? [
          {
            text: "\u{1F310} Web Admin Panel",
            url: `${externalUrl}/admin`,
            style: "primary"
          }
        ] : [],
        {
          text: "\u{1F4D6} Commands",
          callback_data: "menu:help",
          style: "danger"
        }
      ]
    ];
    return { text, markup: { inline_keyboard: rows } };
  }
  function buildEndpointsCategoryView(cat) {
    const base = escapeHtml(getBaseUrl());
    let body = "";
    if (cat === "core") {
      body = [
        "\u{1F3AC} <b>Core Dual-Source Endpoints (MovieBox + MovieLinkBD)</b>",
        "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
        `\u{1F310} Base URL: <code>${base}</code>`,
        "\u{1F510} Auth: Header <code>x-api-key: YOUR_KEY</code> \u0985\u09A5\u09AC\u09BE <code>&amp;api_key=YOUR_KEY</code>",
        "",
        "1\uFE0F\u20E3 <b>Home (Slideshow + Shelves + MLBD Latest)</b>",
        `<code>${base}/api/v1/home?source=all</code>`,
        "   <i>source: all | moviebox | movielinkbd</i>",
        "",
        "2\uFE0F\u20E3 <b>Category / Catalog List</b>",
        `<code>${base}/api/v1/catalog?category=/&amp;page=1&amp;source=all</code>`,
        "",
        "3\uFE0F\u20E3 <b>Dual-Site Search (Separated Results)</b>",
        `<code>${base}/api/v1/search?q=Inception&amp;page=1&amp;source=all</code>`,
        "",
        "4\uFE0F\u20E3 <b>Live Search Suggestions</b>",
        `<code>${base}/api/v1/suggest?q=aven&amp;source=all</code>`,
        "",
        "5\uFE0F\u20E3 <b>Last 24h New Uploads</b>",
        `<code>${base}/api/v1/updates-24h?source=all</code>`
      ].join("\n");
    } else if (cat === "media") {
      body = [
        "\u{1F39E}\uFE0F <b>Details, Direct MP4 Streams &amp; Subtitles (6)</b>",
        "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
        "6\uFE0F\u20E3 <b>Movie / Series Full Details (By Title OR ID)</b>",
        `<code>${base}/api/v1/details?title=Squid+Game</code>`,
        `<code>${base}/api/v1/details?id={subjectId}&amp;slug={detailPath}</code>`,
        `<code>${base}/api/v1/details?path=/movie-slug/</code> <i>(MovieLinkBD)</i>`,
        "",
        "7\uFE0F\u20E3 <b>Direct Stream &amp; Download URLs (By Title OR ID)</b>",
        `<code>${base}/api/v1/stream?title=Squid+Game&amp;se=1&amp;ep=1</code>`,
        `<code>${base}/api/v1/stream?subjectId={id}&amp;detailPath={slug}&amp;se=1&amp;ep=1</code>`,
        "",
        "8\uFE0F\u20E3 <b>Multi-Language Subtitles (SRT/VTT)</b>",
        `<code>${base}/api/v1/captions?subjectId={id}&amp;streamId={streamId}</code>`,
        "",
        "9\uFE0F\u20E3 <b>Related / Recommendations</b>",
        `<code>${base}/api/v1/related?subjectId={id}&amp;page=1</code>`,
        "",
        "\u{1F51F} <b>Comments &amp; Reviews</b>",
        `<code>${base}/api/v1/comments?subjectId={id}&amp;page=0</code>`,
        "",
        "1\uFE0F\u20E31\uFE0F\u20E3 <b>Cast / Actor Filmography</b>",
        `<code>${base}/api/v1/staff?staffId={id}&amp;page=1</code>`
      ].join("\n");
    } else if (cat === "discover") {
      body = [
        "\u{1F525} <b>Trending, Ranking &amp; Filter Endpoints (7)</b>",
        "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
        "1\uFE0F\u20E32\uFE0F\u20E3 <b>Trending Now</b>",
        `<code>${base}/api/v1/trending?page=1&amp;perPage=28</code>`,
        "",
        "1\uFE0F\u20E33\uFE0F\u20E3 <b>Top Ranking Charts</b>",
        `<code>${base}/api/v1/ranking?id=872031290915189720&amp;page=1</code>`,
        "",
        "1\uFE0F\u20E34\uFE0F\u20E3 <b>Hot Search Keywords</b>",
        `<code>${base}/api/v1/hot-search</code>`,
        "",
        "1\uFE0F\u20E35\uFE0F\u20E3 <b>Dual-Site Filter (Genre / Lang / Cat / Year)</b>",
        `<code>${base}/api/v1/filter?source=all&amp;cat=movies&amp;genre=action&amp;lang=bangla&amp;year=2025</code>`,
        "",
        "1\uFE0F\u20E36\uFE0F\u20E3 <b>Filter Options + All Categories / 17 OTTs / Collections</b>",
        `<code>${base}/api/v1/filter-options</code>`,
        `<code>${base}/api/v1/categories</code>`,
        "",
        "1\uFE0F\u20E37\uFE0F\u20E3 <b>OTT Platform Hub (Chorki / Hoichoi / Netflix / Prime / Zee5)</b>",
        `<code>${base}/api/v1/platform?platform=chorki&amp;source=all&amp;page=1</code>`,
        "",
        "1\uFE0F\u20E38\uFE0F\u20E3 <b>Coming Soon / Upcoming &amp; Movie Reels Feed (MP4 + ShortTV)</b>",
        `<code>${base}/api/v1/upcoming?page=1&amp;lang=en</code>`,
        `<code>${base}/api/v1/reels?type=all&amp;page=1&amp;perPage=20</code>`
      ].join("\n");
    } else if (cat === "sports") {
      body = [
        "\u26BD <b>Live Sports, Navigation &amp; Key Status (5)</b>",
        "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
        "1\uFE0F\u20E39\uFE0F\u20E3 <b>Live Sports Matches</b>",
        `<code>${base}/api/v1/sports/matches</code>`,
        "",
        "2\uFE0F\u20E30\uFE0F\u20E3 <b>Sports Leagues</b>",
        `<code>${base}/api/v1/sports/leagues</code>`,
        "",
        "2\uFE0F\u20E31\uFE0F\u20E3 <b>App Bottom Navigation Tabs</b>",
        `<code>${base}/api/v1/bottom-tabs</code>`,
        "",
        "2\uFE0F\u20E32\uFE0F\u20E3 <b>App Info &amp; Latest Metadata</b>",
        `<code>${base}/api/v1/app-info</code>`,
        "",
        "2\uFE0F\u20E33\uFE0F\u20E3 <b>Check Key Plan, Quota &amp; Expiry</b>",
        `<code>${base}/api/v1/status</code>`
      ].join("\n");
    } else {
      body = [
        "\u{1F4BB} <b>Client Integration Guide (Website + Android APK)</b>",
        "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
        "\u{1F310} <b>1) Website / JavaScript (fetch):</b>",
        `<pre>const res = await fetch("${base}/api/v1/home?source=all", {
  headers: { "x-api-key": "YOUR_API_KEY" }
});
const data = await res.json();
// data.moviebox  -&gt; MovieBox Home
// data.movielinkbd -&gt; MovieLinkBD Home</pre>`,
        "",
        "\u{1F4F1} <b>2) Android APK (Kotlin / OkHttp):</b>",
        `<pre>val req = Request.Builder()
  .url("${base}/api/v1/stream?subjectId=ID&amp;detailPath=SLUG&amp;se=1&amp;ep=1")
  .header("x-api-key", "YOUR_API_KEY")
  .header("X-App-Package", BuildConfig.APPLICATION_ID)
  .build()</pre>`,
        "",
        "\u{1F517} <b>3) Quick Browser Test (No Code):</b>",
        `<code>${base}/api/v1/home?source=all&amp;api_key=YOUR_API_KEY</code>`
      ].join("\n");
    }
    const markup = {
      inline_keyboard: [
        [
          {
            text: cat === "core" ? "\u2705 Core (5)" : "\u{1F3AC} Core (5)",
            callback_data: "ep:cat:core",
            style: cat === "core" ? "success" : "primary"
          },
          {
            text: cat === "media" ? "\u2705 Stream (6)" : "\u{1F39E}\uFE0F Stream (6)",
            callback_data: "ep:cat:media",
            style: cat === "media" ? "success" : "primary"
          }
        ],
        [
          {
            text: cat === "discover" ? "\u2705 Discover (7)" : "\u{1F525} Discover (7)",
            callback_data: "ep:cat:discover",
            style: cat === "discover" ? "success" : "primary"
          },
          {
            text: cat === "sports" ? "\u2705 Sports (5)" : "\u26BD Sports (5)",
            callback_data: "ep:cat:sports",
            style: cat === "sports" ? "success" : "primary"
          }
        ],
        [
          {
            text: cat === "code" ? "\u2705 Web & APK Code" : "\u{1F4BB} Web & APK Code",
            callback_data: "ep:cat:code",
            style: cat === "code" ? "success" : "primary"
          },
          { text: "\u2795 Create Key", callback_data: "menu:newkey", style: "success" }
        ],
        [
          { text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "danger" }
        ]
      ]
    };
    return { text: body, markup };
  }
  function buildForwardableClientPack(label, planLabel, expiryText, dailyLimit, minuteLimit, rawKeyOrPlaceholder, allowedDomains, allowedPackages) {
    const base = escapeHtml(getBaseUrl());
    const keyEsc = escapeHtml(rawKeyOrPlaceholder);
    const dailyTxt = dailyLimit === 0 ? "Unlimited/day" : `${dailyLimit.toLocaleString()}/day`;
    const minTxt = minuteLimit === 0 ? "Unlimited req/min" : `${minuteLimit} req/min`;
    return [
      "\u{1F3AC} <b>CinePulse Unified Movie API \u2014 Client Access Pack</b>",
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      `\u{1F464} <b>Client:</b> ${escapeHtml(label)}`,
      `\u{1F4E6} <b>Plan:</b> ${escapeHtml(planLabel)} \xB7 <b>Expiry:</b> ${escapeHtml(expiryText)}`,
      `\u26A1 <b>Quota:</b> ${dailyTxt} \xB7 ${minTxt}`,
      allowedDomains.length ? `\u{1F310} <b>Domain Lock:</b> <code>${escapeHtml(allowedDomains.join(", "))}</code>` : "",
      allowedPackages.length ? `\u{1F4F1} <b>APK Lock:</b> <code>${escapeHtml(allowedPackages.join(", "))}</code>` : "",
      "",
      "\u{1F511} <b>Your API Key:</b>",
      `<code>${keyEsc}</code>`,
      "",
      `\u{1F310} <b>Base URL:</b> <code>${base}</code>`,
      `\u{1F9EA} <b>Live Tester Portal:</b> ${base}/tester`,
      `\u{1F510} <b>Auth Header:</b> <code>x-api-key: ${keyEsc}</code>`,
      `<i>(Or pass <code>?apiKey=${keyEsc}</code> / <code>?api_key=${keyEsc}</code> in URL)</i>`,
      "",
      "\u26A1 <b>Instant Test Link (Open in Browser):</b>",
      `<code>${base}/api/v1/home?source=all&amp;apiKey=${keyEsc}</code>`,
      "",
      "\u{1F4E1} <b>All 25 Live Endpoints (MovieBox + MovieLinkBD):</b>",
      "<b>\u2022 Core, Reels &amp; Categories:</b>",
      "  <code>/api/v1/home?source=all&amp;lang=en</code>",
      "  <code>/api/v1/reels?type=all&amp;page=1</code> <i>(Direct HD MP4 Trailer Reels + ShortTV Vertical Drama)</i>",
      "  <code>/api/v1/categories</code> <i>(All 17 OTTs, 14 Collections, 26 Languages, 23 Genres, 18+, WWE)</i>",
      "  <code>/api/v1/catalog?category=/ott/chorki|/adult18plus|/web/midnight&amp;page=1&amp;source=all</code>",
      "  <code>/api/v1/search?q=Inception&amp;page=1&amp;source=all</code>",
      "  <code>/api/v1/suggest?q=aven&amp;source=all</code> \xB7 <code>/api/v1/updates-24h?source=all</code>",
      "<b>\u2022 Details, Direct Stream &amp; Subtitles (By Title OR ID):</b>",
      "  <code>/api/v1/details?title=Squid+Game</code>",
      "  <code>/api/v1/stream?title=Squid+Game&amp;se=1&amp;ep=1</code>",
      "  <code>/api/v1/captions?subjectId={id}&amp;streamId={streamId}</code>",
      "  <code>/api/v1/related?subjectId={id}</code> \xB7 <code>/api/v1/comments?subjectId={id}</code>",
      "  <code>/api/v1/staff?staffId={id}</code>",
      "<b>\u2022 Discovery, OTT &amp; Dual-Site Filters:</b>",
      "  <code>/api/v1/trending</code> \xB7 <code>/api/v1/ranking?list=top&amp;source=all</code> \xB7 <code>/api/v1/hot-search</code>",
      "  <code>/api/v1/filter?source=all&amp;cat=movies&amp;genre=action&amp;year=2025</code> \xB7 <code>/api/v1/filter-options</code>",
      "  <code>/api/v1/platform?platform=chorki|netflix</code> \xB7 <code>/api/v1/upcoming</code>",
      "<b>\u2022 Sports &amp; Utility:</b>",
      "  <code>/api/v1/sports/matches</code> \xB7 <code>/api/v1/sports/leagues</code>",
      "  <code>/api/v1/bottom-tabs</code> \xB7 <code>/api/v1/app-info</code> \xB7 <code>/api/v1/status</code>",
      "",
      "<i>\u{1F4A1} Note: Supports <code>source=moviebox|movielinkbd|all</code> &amp; <code>lang=en|hi|bn|ar|fr|id|ur</code>. Both sites stay cleanly separated.</i>"
    ].filter(Boolean).join("\n");
  }
  function buildPlanPickerView() {
    const text = [
      "\u2728 <b>Create New Client API Key</b>",
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      "\u{1F4E6} <b>Step 1/2:</b> \u09A8\u09BF\u099A \u09A5\u09C7\u0995\u09C7 \u09AA\u09CD\u09B2\u09CD\u09AF\u09BE\u09A8 \u09B8\u09BF\u09B2\u09C7\u0995\u09CD\u099F \u0995\u09B0\u09C1\u09A8 \u{1F447}"
    ].join("\n");
    const markup = {
      inline_keyboard: [
        [
          { text: "\u26A1 1-Hour Demo (300/d)", callback_data: "nk:plan:trial1h", style: "primary" },
          { text: "\u23F1\uFE0F 6-Hour Trial (600/d)", callback_data: "nk:plan:trial6h", style: "primary" }
        ],
        [
          { text: "\u23F1\uFE0F 12-Hour Trial (1K/d)", callback_data: "nk:plan:trial12h", style: "primary" },
          { text: "\u{1F7E2} 24-Hour Trial (2K/d)", callback_data: "nk:plan:trial24h", style: "success" }
        ],
        [
          { text: "\u{1F7E2} 3-Day Trial (3K/d)", callback_data: "nk:plan:trial3d", style: "success" },
          { text: "\u{1F7E2} 7-Day Trial (5K/d)", callback_data: "nk:plan:trial7d", style: "success" }
        ],
        [
          { text: "\u267E\uFE0F 15 Days (Unlimited)", callback_data: "nk:plan:15d", style: "success" },
          { text: "\u267E\uFE0F 1 Month (Unlimited)", callback_data: "nk:plan:1m", style: "success" }
        ],
        [
          { text: "\u267E\uFE0F 2 Months (Unlimited)", callback_data: "nk:plan:2m", style: "success" },
          { text: "\u267E\uFE0F 3 Months (Unlimited)", callback_data: "nk:plan:3m", style: "success" }
        ],
        [
          { text: "\u267E\uFE0F 6 Months (Unlimited)", callback_data: "nk:plan:6m", style: "success" },
          { text: "\u267E\uFE0F 1 Year (Unlimited)", callback_data: "nk:plan:1y", style: "success" }
        ],
        [
          { text: "\u{1F451} Lifetime (Unlimited \xB7 600/min)", callback_data: "nk:plan:lifetime", style: "primary" }
        ],
        [
          { text: "\u274C Cancel & Back", callback_data: "menu:home", style: "danger" }
        ]
      ]
    };
    return { text, markup };
  }
  function buildNamePromptView(plan) {
    const def = SUBSCRIPTION_PLANS[plan];
    const dailyTxt = def.defaultDailyLimit === 0 ? "Unlimited/day" : `${def.defaultDailyLimit.toLocaleString()}/day`;
    const text = [
      "\u2728 <b>Create New Client API Key</b>",
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      `\u{1F4E6} Selected Plan: <b>${escapeHtml(def.label)}</b>`,
      `\u26A1 Quota: <b>${dailyTxt}</b> \xB7 ${def.defaultMinuteLimit}/min`,
      "",
      "\u270D\uFE0F <b>Step 2/2:</b> \u098F\u0996\u09A8 \u0995\u09CD\u09B2\u09BE\u09AF\u09BC\u09C7\u09A8\u09CD\u099F\u09C7\u09B0 \u09A8\u09BE\u09AE \u09B2\u09BF\u0996\u09C7 \u09AA\u09BE\u09A0\u09BE\u09A8",
      "<i>\u0989\u09A6\u09BE\u09B9\u09B0\u09A3:</i> <code>RahimApp</code> \u0985\u09A5\u09AC\u09BE <code>RahimSite mysite.com</code>",
      "",
      "\u{1F447} \u0985\u09A5\u09AC\u09BE \u09A8\u09BF\u099A\u09C7\u09B0 \u09B8\u09AC\u09C1\u099C \u09AC\u09BE\u099F\u09A8\u09C7 \u0995\u09CD\u09B2\u09BF\u0995 \u0995\u09B0\u09C7 \u09B8\u09BE\u09A5\u09C7 \u09B8\u09BE\u09A5\u09C7 \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09C1\u09A8:"
    ].join("\n");
    const markup = {
      inline_keyboard: [
        [
          {
            text: `\u26A1 Instant Generate (${def.label})`,
            callback_data: `nk:instant:${plan}`,
            style: "success"
          }
        ],
        [
          { text: "\u{1F504} Change Plan", callback_data: "menu:newkey", style: "primary" },
          { text: "\u274C Cancel", callback_data: "nk:cancel", style: "danger" }
        ]
      ]
    };
    return { text, markup };
  }
  function buildCreatedKeyView(rawKey, record) {
    cacheRecentRawKey(record.id, rawKey);
    const base = escapeHtml(getBaseUrl());
    const keyEsc = escapeHtml(rawKey);
    const text = [
      "\u2705 <b>New API Key Created!</b>",
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      `\u{1F464} Client: <b>${escapeHtml(record.label)}</b>`,
      `\u{1F4E6} Plan: <b>${SUBSCRIPTION_PLANS[record.plan].label}</b>`,
      `\u23F3 Expiry: <b>${formatExpiry(record.expiresAt)}</b>`,
      `\u26A1 Quota: ${record.dailyLimit === 0 ? "Unlimited/day" : `${record.dailyLimit.toLocaleString()}/day`} \xB7 ${record.minuteLimit === 0 ? "Unlimited" : `${record.minuteLimit}/min`}`,
      record.allowedDomains.length ? `\u{1F310} Domain Lock: <code>${escapeHtml(record.allowedDomains.join(", "))}</code>` : "",
      record.allowedPackages.length ? `\u{1F4F1} APK Lock: <code>${escapeHtml(record.allowedPackages.join(", "))}</code>` : "",
      "",
      "\u{1F511} <b>API Key (\u0995\u09AA\u09BF \u0995\u09B0\u09C7 \u09B0\u09BE\u0996\u09C1\u09A8):</b>",
      `<code>${keyEsc}</code>`,
      "",
      "\u26A1 <b>Quick Endpoints (Browser / Web / APK):</b>",
      `\u2022 Home: <code>${base}/api/v1/home?source=all&amp;api_key=${keyEsc}</code>`,
      `\u2022 Search: <code>${base}/api/v1/search?q=Inception&amp;source=all</code>`,
      `\u2022 Details: <code>${base}/api/v1/details?id={id}&amp;slug={slug}</code>`,
      `\u2022 Stream: <code>${base}/api/v1/stream?subjectId={id}&amp;detailPath={slug}&amp;se=1&amp;ep=1</code>`,
      `\u2022 24h Updates: <code>${base}/api/v1/updates-24h?source=all</code>`,
      `\u2022 Header: <code>x-api-key: ${keyEsc}</code>`,
      "",
      "\u{1F447} <i>\u0995\u09CD\u09B2\u09BE\u09AF\u09BC\u09C7\u09A8\u09CD\u099F\u0995\u09C7 \u09AB\u09B0\u09CB\u09AF\u09BC\u09BE\u09B0\u09CD\u09A1 \u0995\u09B0\u09BE\u09B0 \u099C\u09A8\u09CD\u09AF \u09A8\u09BF\u099A\u09C7\u09B0 \u09B8\u09AC\u09C1\u099C \u09AC\u09BE\u099F\u09A8\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8:</i>"
    ].filter(Boolean).join("\n");
    const markup = {
      inline_keyboard: [
        [
          {
            text: "\u{1F4E4} Send Client Pack (All 25 Endpoints)",
            callback_data: `key:pack:${record.id}`,
            style: "success"
          }
        ],
        [
          { text: "\u{1F4E1} Browse All Endpoints", callback_data: "ep:cat:core", style: "primary" },
          { text: "\u2699\uFE0F Manage Key", callback_data: `key:view:${record.id}`, style: "primary" }
        ],
        [
          { text: "\u2795 Create Another", callback_data: "menu:newkey", style: "success" },
          { text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "danger" }
        ]
      ]
    };
    return { text, markup };
  }
  function buildKeysListView(pageInput, manageMode = false) {
    const list = keyStore.listKeys();
    if (list.length === 0) {
      return {
        text: [
          "\u{1F511} <b>API Keys (0)</b>",
          "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
          "\u098F\u0996\u09A8\u09CB \u0995\u09CB\u09A8\u09CB API Key \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09BE \u09B9\u09AF\u09BC\u09A8\u09BF\u0964",
          "\u09A8\u09BF\u099A\u09C7\u09B0 \u09B8\u09AC\u09C1\u099C \u09AC\u09BE\u099F\u09A8\u09C7 \u0995\u09CD\u09B2\u09BF\u0995 \u0995\u09B0\u09C7 \u09AA\u09CD\u09B0\u09A5\u09AE Key \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09C1\u09A8 \u{1F447}"
        ].join("\n"),
        markup: {
          inline_keyboard: [
            [{ text: "\u2795 Create First API Key", callback_data: "menu:newkey", style: "success" }],
            [{ text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "danger" }]
          ]
        }
      };
    }
    const totalPages = Math.max(1, Math.ceil(list.length / KEYS_PER_PAGE));
    const page = Math.max(0, Math.min(pageInput, totalPages - 1));
    const slice = list.slice(page * KEYS_PER_PAGE, (page + 1) * KEYS_PER_PAGE);
    const headerTitle = manageMode ? `\u26D4 <b>Quick Ban / Renew / Delete (${list.length})</b>` : `\u{1F511} <b>All API Keys (${list.length})</b>`;
    const summaryLines = slice.map((k) => {
      const icon = k.status !== "active" ? "\u{1F534}" : k.isExpired ? "\u{1F7E1}" : "\u{1F7E2}";
      const statusTxt = k.status !== "active" ? k.status.toUpperCase() : k.isExpired ? "EXPIRED" : "ACTIVE";
      const limitStr = k.dailyLimit === 0 ? "\u221E" : String(k.dailyLimit);
      return `${icon} <b>${escapeHtml(k.label)}</b> \xB7 ${SUBSCRIPTION_PLANS[k.plan].label} \xB7 ${statusTxt} (${k.todayHits}/${limitStr})`;
    });
    const text = [
      headerTitle,
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      ...summaryLines,
      "",
      `\u{1F4C4} Page <b>${page + 1}/${totalPages}</b> \u2014 <i>\u09AF\u09C7 Key \u0995\u09A8\u09CD\u099F\u09CD\u09B0\u09CB\u09B2 \u0995\u09B0\u09AC\u09C7\u09A8 \u09A4\u09BE\u09A4\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8 \u{1F447}</i>`
    ].join("\n");
    const rows = slice.map((k) => {
      const isHealthy = k.status === "active" && !k.isExpired;
      const icon = isHealthy ? "\u{1F7E2}" : "\u{1F534}";
      const shortName = k.label.length > 18 ? `${k.label.slice(0, 17)}\u2026` : k.label;
      return [
        {
          text: `${icon} ${shortName} \xB7 ${k.plan} (${formatShortExpiry(k.expiresAt)})`,
          callback_data: `key:view:${k.id}`,
          style: isHealthy ? "success" : "danger"
        }
      ];
    });
    if (totalPages > 1) {
      const prefix = manageMode ? "menu:manage" : "menu:keys";
      const navRow = [];
      if (page > 0) {
        navRow.push({ text: "\u25C0\uFE0F Prev", callback_data: `${prefix}:${page - 1}`, style: "primary" });
      }
      navRow.push({
        text: `\u{1F4C4} ${page + 1}/${totalPages}`,
        callback_data: `${prefix}:${page}`
      });
      if (page < totalPages - 1) {
        navRow.push({ text: "Next \u25B6\uFE0F", callback_data: `${prefix}:${page + 1}`, style: "primary" });
      }
      rows.push(navRow);
    }
    rows.push([
      { text: "\u2795 New Key", callback_data: "menu:newkey", style: "success" },
      {
        text: "\u{1F504} Refresh",
        callback_data: `${manageMode ? "menu:manage" : "menu:keys"}:${page}`,
        style: "primary"
      },
      { text: "\u{1F3E0} Menu", callback_data: "menu:home", style: "danger" }
    ]);
    return { text, markup: { inline_keyboard: rows } };
  }
  function buildKeyDetailView(keyId) {
    const rec = keyStore.listKeys().find((k) => k.id === keyId);
    if (!rec) {
      return {
        found: false,
        text: "\u274C <b>Key not found</b> (\u09B9\u09AF\u09BC\u09A4\u09CB \u09A1\u09BF\u09B2\u09BF\u099F \u09B9\u09AF\u09BC\u09C7 \u0997\u09C7\u099B\u09C7)\u0964",
        markup: {
          inline_keyboard: [
            [{ text: "\u{1F511} All Keys", callback_data: "menu:keys:0", style: "success" }],
            [{ text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "danger" }]
          ]
        }
      };
    }
    const statusBadge = rec.status !== "active" ? `\u{1F534} <b>${rec.status.toUpperCase()}</b>` : rec.isExpired ? "\u{1F7E1} <b>EXPIRED</b>" : "\u{1F7E2} <b>ACTIVE</b>";
    const lockText = [
      rec.allowedDomains.length ? `Domain: ${rec.allowedDomains.join(", ")}` : "",
      rec.allowedPackages.length ? `APK: ${rec.allowedPackages.join(", ")}` : ""
    ].filter(Boolean).join(" | ");
    const text = [
      `\u{1F511} <b>${escapeHtml(rec.label)}</b>`,
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      `\u2022 Status: ${statusBadge}`,
      `\u2022 Key ID: <code>${rec.id}</code> (${escapeHtml(rec.prefix)}\u2026)`,
      `\u2022 Plan: <b>${SUBSCRIPTION_PLANS[rec.plan].label}</b>`,
      `\u2022 Expiry: <b>${formatExpiry(rec.expiresAt)}</b>`,
      `\u2022 Today Hits: <b>${rec.todayHits.toLocaleString()} / ${rec.dailyLimit === 0 ? "Unlimited (\u221E)" : rec.dailyLimit.toLocaleString()}</b>`,
      `\u2022 Total Hits: <b>${rec.totalHits.toLocaleString()}</b> \xB7 Limit: ${rec.minuteLimit === 0 ? "Unlimited" : `${rec.minuteLimit}/min`}`,
      `\u2022 Lock: ${lockText ? `<code>${escapeHtml(lockText)}</code>` : "None (Any Site / APK)"}`
    ].join("\n");
    const rows = [
      [
        rec.status === "active" ? { text: "\u26D4 Ban / Pause Key", callback_data: `key:ban:${rec.id}`, style: "danger" } : { text: "\u2705 Unban / Activate", callback_data: `key:unban:${rec.id}`, style: "success" },
        { text: "\u{1F504} Renew Plan", callback_data: `key:renewmenu:${rec.id}`, style: "success" }
      ],
      [
        {
          text: "\u{1F4E4} Send Client Pack",
          callback_data: `key:pack:${rec.id}`,
          style: "primary"
        },
        {
          text: "\u{1F511} Regenerate Key",
          callback_data: `key:rotateask:${rec.id}`,
          style: "success"
        }
      ],
      [
        {
          text: "\u267B\uFE0F Reset Today Quota",
          callback_data: `key:resetquota:${rec.id}`,
          style: "primary"
        },
        {
          text: rec.dailyLimit === 0 ? "\u{1F680} Boost Speed (+100/m)" : "\u267E\uFE0F Set Unlimited",
          callback_data: `key:boostquota:${rec.id}`,
          style: "success"
        }
      ],
      [
        {
          text: "\u{1F5D1}\uFE0F Delete Permanently",
          callback_data: `key:delask:${rec.id}`,
          style: "danger"
        }
      ],
      [
        { text: "\u2B05\uFE0F All Keys", callback_data: "menu:keys:0", style: "primary" },
        { text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "success" }
      ]
    ];
    return { found: true, text, markup: { inline_keyboard: rows } };
  }
  function buildExpiringSoonView() {
    const soon = keyStore.listExpiringSoon(24);
    if (soon.length === 0) {
      return {
        text: [
          "\u23F3 <b>Expiring Within 24 Hours (0)</b>",
          "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
          "\u0986\u0997\u09BE\u09AE\u09C0 \u09E8\u09EA \u0998\u09A3\u09CD\u099F\u09BE\u09B0 \u09AE\u09A7\u09CD\u09AF\u09C7 \u0995\u09CB\u09A8\u09CB Active Key \u098F\u0995\u09CD\u09B8\u09AA\u09BE\u09DF\u09BE\u09B0 \u09B9\u099A\u09CD\u099B\u09C7 \u09A8\u09BE \u2705"
        ].join("\n"),
        markup: {
          inline_keyboard: [
            [{ text: "\u{1F9F9} Clean Expired Keys", callback_data: "menu:cleanexpired", style: "danger" }],
            [{ text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "success" }]
          ]
        }
      };
    }
    const lines = soon.slice(0, 15).map(
      (k) => `\u23F3 <b>${escapeHtml(k.label)}</b> \xB7 ${SUBSCRIPTION_PLANS[k.plan]?.label || k.plan} \xB7 <b>${formatShortExpiry(k.expiresAt)} left</b>`
    );
    const rows = soon.slice(0, 6).map((k) => [
      {
        text: `\u{1F504} Renew ${k.label.slice(0, 16)} (${formatShortExpiry(k.expiresAt)})`,
        callback_data: `key:renewmenu:${k.id}`,
        style: "success"
      }
    ]);
    rows.push([{ text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "danger" }]);
    return {
      text: [
        `\u23F3 <b>Expiring Within 24 Hours (${soon.length})</b>`,
        "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
        ...lines,
        "",
        "\u{1F447} <i>\u09B0\u09BF\u09A8\u09BF\u0989 \u0995\u09B0\u09A4\u09C7 \u09A8\u09BF\u099A\u09C7\u09B0 \u09AC\u09BE\u099F\u09A8\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8:</i>"
      ].join("\n"),
      markup: { inline_keyboard: rows }
    };
  }
  function buildRenewPickerView(keyId) {
    const rec = keyStore.findByIdOrPrefix(keyId);
    const label = rec ? escapeHtml(rec.label) : keyId;
    const text = [
      `\u{1F504} <b>Renew Key \u2014 ${label}</b>`,
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      "\u09A8\u09A4\u09C1\u09A8 \u09AE\u09C7\u09AF\u09BC\u09BE\u09A6 \u09AC\u09BE\u09A1\u09BC\u09BE\u09A4\u09C7 \u09A8\u09BF\u099A\u09C7\u09B0 \u09B8\u09AC\u09C1\u099C \u09AA\u09CD\u09B2\u09CD\u09AF\u09BE\u09A8 \u09AC\u09BE\u099F\u09A8\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8 \u{1F447}"
    ].join("\n");
    const markup = {
      inline_keyboard: [
        [
          { text: "\u26A1 +1h Demo", callback_data: `key:renew:${keyId}:trial1h`, style: "primary" },
          { text: "\u23F1\uFE0F +24h Trial", callback_data: `key:renew:${keyId}:trial24h`, style: "success" }
        ],
        [
          { text: "\u{1F7E2} +3d Trial", callback_data: `key:renew:${keyId}:trial3d`, style: "success" },
          { text: "\u{1F7E2} +7d Trial", callback_data: `key:renew:${keyId}:trial7d`, style: "success" }
        ],
        [
          { text: "\u{1F7E2} +15 Days", callback_data: `key:renew:${keyId}:15d`, style: "success" },
          { text: "\u{1F7E2} +1 Month", callback_data: `key:renew:${keyId}:1m`, style: "success" }
        ],
        [
          { text: "\u{1F7E2} +3 Months", callback_data: `key:renew:${keyId}:3m`, style: "success" },
          { text: "\u{1F7E2} +6 Months", callback_data: `key:renew:${keyId}:6m`, style: "success" }
        ],
        [
          { text: "\u{1F7E2} +1 Year", callback_data: `key:renew:${keyId}:1y`, style: "success" },
          { text: "\u{1F451} Lifetime", callback_data: `key:renew:${keyId}:lifetime`, style: "primary" }
        ],
        [
          { text: "\u274C Cancel", callback_data: `key:view:${keyId}`, style: "danger" }
        ]
      ]
    };
    return { text, markup };
  }
  function buildDeleteConfirmView(keyId) {
    const rec = keyStore.findByIdOrPrefix(keyId);
    const label = rec ? escapeHtml(rec.label) : keyId;
    const text = [
      "\u26A0\uFE0F <b>Confirm Permanent Delete</b>",
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      `\u0986\u09AA\u09A8\u09BF \u0995\u09BF \u09A8\u09BF\u09B6\u09CD\u099A\u09BF\u09A4\u09AD\u09BE\u09AC\u09C7 <b>${label}</b> (<code>${escapeHtml(keyId)}</code>) \u09A1\u09BF\u09B2\u09BF\u099F \u0995\u09B0\u09A4\u09C7 \u099A\u09BE\u09A8?`,
      "<i>\u09A1\u09BF\u09B2\u09BF\u099F \u0995\u09B0\u09B2\u09C7 \u098F\u0987 Key \u0986\u09B0 \u09B0\u09BF\u0995\u09AD\u09BE\u09B0 \u0995\u09B0\u09BE \u09AF\u09BE\u09AC\u09C7 \u09A8\u09BE!</i>"
    ].join("\n");
    const markup = {
      inline_keyboard: [
        [
          { text: "\u{1F5D1}\uFE0F Yes, Delete Forever", callback_data: `key:delconfirm:${keyId}`, style: "danger" }
        ],
        [
          { text: "\u{1F6E1}\uFE0F No, Keep Key", callback_data: `key:view:${keyId}`, style: "success" }
        ]
      ]
    };
    return { text, markup };
  }
  function buildStatsView() {
    const st = keyStore.getStats();
    const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
    const text = [
      "\u{1F4CA} <b>CinePulse API Server Stats</b>",
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      `\u{1F7E2} Active Keys: <b>${st.activeKeys}</b> / ${st.totalKeys}`,
      `\u{1F7E1} Expired: <b>${st.expiredKeys}</b>   \u2022   \u{1F534} Paused: <b>${st.pausedOrRevokedKeys}</b>`,
      `\u26A1 Total API Hits: <b>${st.totalHits.toLocaleString()}</b>`,
      `\u{1F4BE} Key DB Size: <b>${(st.storageBytes / 1024).toFixed(2)} KB</b> (Zero video storage)`,
      `\u{1F5C4}\uFE0F Storage: <code>${escapeHtml(st.storageBackend)}</code>`,
      `\u{1F9E0} Server RAM: <b>${memMb} MB</b>`,
      `\u{1F916} Bot Mode: <b>${status.mode.toUpperCase()}</b> (${status.updatesHandled} events)`
    ].join("\n");
    const markup = {
      inline_keyboard: [
        [
          { text: "\u{1F504} Refresh Stats", callback_data: "menu:stats", style: "success" },
          { text: "\u{1FA7A} Live Health", callback_data: "menu:health", style: "primary" }
        ],
        [
          { text: "\u{1F511} All Keys", callback_data: "menu:keys:0", style: "success" },
          { text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "danger" }
        ]
      ]
    };
    return { text, markup };
  }
  function buildHelpView() {
    const text = [
      "\u{1F4D6} <b>Quick Slash Commands</b>",
      "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
      "\u2022 <code>/start</code> \u2014 Open Button Control Panel",
      "\u2022 <code>/trial1h [Name]</code> \u2014 Instant 1-Hour Demo Key",
      "\u2022 <code>/trial24h [Name]</code> \u2014 Instant 24-Hour Trial Key",
      "\u2022 <code>/endpoints</code> \u2014 All 25 API Endpoints + Code",
      "\u2022 <code>/newkey Name 1m [domain_or_pkg]</code>",
      "  Plans: <code>1h</code> <code>6h</code> <code>12h</code> <code>24h</code> <code>3d</code> <code>7d</code> <code>15d</code> <code>1m</code> <code>2m</code> <code>3m</code> <code>6m</code> <code>1y</code> <code>lifetime</code>",
      "\u2022 <code>/renew &lt;id&gt; &lt;plan&gt;</code> \u2014 Extend plan",
      "\u2022 <code>/quota &lt;id&gt; &lt;dailyLimit&gt; [minLimit]</code> \u2014 Custom quota",
      "\u2022 <code>/expiring</code> \u2014 Keys expiring in 24h",
      "\u2022 <code>/cleanexpired</code> \u2014 Remove all expired trial keys",
      "\u2022 <code>/ban &lt;id&gt;</code> / <code>/unban &lt;id&gt;</code> \u2014 Pause / Activate",
      "\u2022 <code>/delkey &lt;id&gt;</code> \u2014 Delete key",
      "\u2022 <code>/keys</code> \xB7 <code>/stats</code> \xB7 <code>/health</code>"
    ].join("\n");
    const markup = {
      inline_keyboard: [
        [
          { text: "\u2795 Create Key", callback_data: "menu:newkey", style: "success" },
          { text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "danger" }
        ]
      ]
    };
    return { text, markup };
  }
  function isAuthorizedAdmin(userId) {
    const idStr = String(userId);
    return adminIds.size > 0 && adminIds.has(idStr);
  }
  async function handleCallbackQuery(cq) {
    const fromId = String(cq.from.id);
    if (!isAuthorizedAdmin(cq.from.id)) {
      await answerCallback(
        cq.id,
        `\u26D4 Access Denied. Your ID: ${fromId}`,
        true
      );
      return;
    }
    const chatId = cq.message?.chat.id;
    const messageId = cq.message?.message_id;
    const data = String(cq.data || "").trim();
    if (!chatId || !messageId || !data) {
      await answerCallback(cq.id);
      return;
    }
    status.updatesHandled += 1;
    if (data === "menu:home") {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id);
      const v = buildMainMenuView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data === "menu:newkey") {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id);
      const v = buildPlanPickerView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data === "nk:cancel") {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id, "Cancelled");
      const v = buildMainMenuView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("nk:plan:")) {
      const plan = keyStore.normalizePlan(data.slice("nk:plan:".length));
      if (!plan) {
        await answerCallback(cq.id, "Invalid plan", true);
        return;
      }
      pendingWizards.set(fromId, { plan, expiresAt: Date.now() + 5 * 6e4 });
      await answerCallback(cq.id, `Selected: ${SUBSCRIPTION_PLANS[plan].label}`);
      const v = buildNamePromptView(plan);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("nk:instant:")) {
      const plan = keyStore.normalizePlan(data.slice("nk:instant:".length));
      pendingWizards.delete(fromId);
      if (!plan) {
        await answerCallback(cq.id, "Invalid plan", true);
        return;
      }
      try {
        const autoLabel = `Client-${(/* @__PURE__ */ new Date()).toISOString().slice(5, 10).replace("-", "")}-${crypto4.randomBytes(2).toString("hex").toUpperCase()}`;
        const { rawKey, record } = await keyStore.createKey({ label: autoLabel, plan });
        await answerCallback(cq.id, "\u2705 API Key Generated!");
        const v = buildCreatedKeyView(rawKey, record);
        await editTelegramMessage(chatId, messageId, v.text, v.markup);
      } catch (err) {
        await answerCallback(cq.id, `\u274C ${err?.message || "Failed"}`, true);
      }
      return;
    }
    if (data.startsWith("menu:keys:") || data.startsWith("menu:manage:")) {
      pendingWizards.delete(fromId);
      const manageMode = data.startsWith("menu:manage:");
      const pageNum = parseInt(data.split(":")[2] || "0", 10) || 0;
      await answerCallback(cq.id);
      const v = buildKeysListView(pageNum, manageMode);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data === "menu:stats") {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id, "\u{1F4CA} Stats updated");
      const v = buildStatsView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data === "menu:health") {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id, "\u{1FA7A} Checking live mirrors...");
      const summary = await hooks.getLiveHealthSummary();
      const markup = {
        inline_keyboard: [
          [
            { text: "\u{1F504} Re-check Health", callback_data: "menu:health", style: "success" },
            { text: "\u{1F4CA} Server Stats", callback_data: "menu:stats", style: "primary" }
          ],
          [
            { text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "danger" }
          ]
        ]
      };
      await editTelegramMessage(chatId, messageId, summary, markup);
      return;
    }
    if (data === "menu:expiring") {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id);
      const v = buildExpiringSoonView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data === "menu:cleanexpired") {
      pendingWizards.delete(fromId);
      const removed = await keyStore.purgeExpiredKeys();
      await answerCallback(
        cq.id,
        removed > 0 ? `\u{1F9F9} Removed ${removed} expired key(s)` : "\u2705 No expired keys to clean",
        true
      );
      const v = buildMainMenuView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data === "menu:help") {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id);
      const v = buildHelpView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("ep:cat:")) {
      pendingWizards.delete(fromId);
      const rawCat = data.slice("ep:cat:".length);
      const cat = rawCat === "media" || rawCat === "discover" || rawCat === "sports" || rawCat === "code" ? rawCat : "core";
      await answerCallback(cq.id);
      const v = buildEndpointsCategoryView(cat);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("key:pack:")) {
      const keyId = data.slice("key:pack:".length);
      const rec = keyStore.findByIdOrPrefix(keyId);
      if (!rec) {
        await answerCallback(cq.id, "\u274C Key not found", true);
        return;
      }
      const cachedRaw = getRecentRawKey(rec.id);
      const rawOrHint = cachedRaw || `${rec.prefix}...(paste_full_key_here)`;
      const warningPrefix = cachedRaw ? "" : "\u26A0\uFE0F <i>\u09A8\u09BF\u09B0\u09BE\u09AA\u09A4\u09CD\u09A4\u09BE\u09B0 \u099C\u09A8\u09CD\u09AF \u09AA\u09C1\u09B0\u09CB\u09A8\u09CB Key \u09B9\u09CD\u09AF\u09BE\u09B6 \u0995\u09B0\u09C7 \u09B0\u09BE\u0996\u09BE \u09B9\u09AF\u09BC\u0964 \u09A8\u09BF\u099A\u09C7 \u0986\u09B8\u09B2 Key \u09AC\u09B8\u09BF\u09AF\u09BC\u09C7 \u09AA\u09BE\u09A0\u09BE\u09A8, \u0985\u09A5\u09AC\u09BE \u09A8\u09BF\u099A\u09C7\u09B0 <b>Regenerate Key</b> \u09AC\u09BE\u099F\u09A8\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C7 \u09A8\u09A4\u09C1\u09A8 \u09AB\u09C1\u09B2 Key \u09A8\u09BF\u09A8\u0964</i>\n\n";
      const packText = warningPrefix + buildForwardableClientPack(
        rec.label,
        SUBSCRIPTION_PLANS[rec.plan].label,
        formatExpiry(rec.expiresAt),
        rec.dailyLimit,
        rec.minuteLimit,
        rawOrHint,
        rec.allowedDomains,
        rec.allowedPackages
      );
      await answerCallback(cq.id, "\u{1F4E4} Forwardable Client Pack sent below!");
      await sendTelegramMessage(chatId, packText, {
        inline_keyboard: [
          ...!cachedRaw ? [
            [
              {
                text: "\u{1F511} Regenerate Full Working Key",
                callback_data: `key:rotateask:${rec.id}`,
                style: "success"
              }
            ]
          ] : [],
          [
            { text: "\u{1F4BB} Web & APK Code Guide", callback_data: "ep:cat:code", style: "primary" },
            { text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "success" }
          ]
        ]
      });
      return;
    }
    if (data.startsWith("key:rotateask:")) {
      const keyId = data.slice("key:rotateask:".length);
      const rec = keyStore.findByIdOrPrefix(keyId);
      if (!rec) {
        await answerCallback(cq.id, "\u274C Key not found", true);
        return;
      }
      await answerCallback(cq.id);
      await editTelegramMessage(
        chatId,
        messageId,
        [
          "\u{1F511} <b>Regenerate API Key?</b>",
          "\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501",
          `\u{1F464} Client: <b>${escapeHtml(rec.label)}</b>`,
          `\u{1F4E6} Plan: <b>${SUBSCRIPTION_PLANS[rec.plan].label}</b> (${formatExpiry(rec.expiresAt)})`,
          "",
          "<i>\u09A8\u09A4\u09C1\u09A8 \u09AB\u09C1\u09B2 Key \u09A4\u09C8\u09B0\u09BF \u09B9\u09AC\u09C7 (\u0986\u0997\u09C7\u09B0 Key \u09AC\u09BE\u09A4\u09BF\u09B2 \u09B9\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AC\u09C7, \u0995\u09BF\u09A8\u09CD\u09A4\u09C1 \u09AA\u09CD\u09B2\u09CD\u09AF\u09BE\u09A8 \u0993 \u09AE\u09C7\u09AF\u09BC\u09BE\u09A6 \u09A0\u09BF\u0995 \u09A5\u09BE\u0995\u09AC\u09C7)\u0964</i>"
        ].join("\n"),
        {
          inline_keyboard: [
            [
              {
                text: "\u2705 Yes, Generate New Full Key",
                callback_data: `key:rotateconfirm:${rec.id}`,
                style: "success"
              }
            ],
            [
              {
                text: "\u274C Cancel",
                callback_data: `key:view:${rec.id}`,
                style: "danger"
              }
            ]
          ]
        }
      );
      return;
    }
    if (data.startsWith("key:rotateconfirm:")) {
      const keyId = data.slice("key:rotateconfirm:".length);
      const rotated = await keyStore.rotateKey(keyId);
      if (!rotated) {
        await answerCallback(cq.id, "\u274C Key not found", true);
        return;
      }
      cacheRecentRawKey(rotated.record.id, rotated.rawKey);
      await answerCallback(cq.id, "\u2705 New Full Key Generated!");
      const packText = buildForwardableClientPack(
        rotated.record.label,
        SUBSCRIPTION_PLANS[rotated.record.plan].label,
        formatExpiry(rotated.record.expiresAt),
        rotated.record.dailyLimit,
        rotated.record.minuteLimit,
        rotated.rawKey,
        rotated.record.allowedDomains,
        rotated.record.allowedPackages
      );
      await editTelegramMessage(chatId, messageId, packText, {
        inline_keyboard: [
          [
            { text: "\u2699\uFE0F Manage Key", callback_data: `key:view:${rotated.record.id}`, style: "primary" },
            { text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "danger" }
          ]
        ]
      });
      return;
    }
    if (data.startsWith("key:view:")) {
      const keyId = data.slice("key:view:".length);
      await answerCallback(cq.id);
      const v = buildKeyDetailView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("key:ban:")) {
      const keyId = data.slice("key:ban:".length);
      const updated = await keyStore.setKeyStatus(keyId, "paused");
      await answerCallback(cq.id, updated ? "\u26D4 Key Paused / Banned!" : "\u274C Key not found");
      const v = buildKeyDetailView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("key:unban:")) {
      const keyId = data.slice("key:unban:".length);
      const updated = await keyStore.setKeyStatus(keyId, "active");
      await answerCallback(cq.id, updated ? "\u2705 Key Activated!" : "\u274C Key not found");
      const v = buildKeyDetailView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("key:renewmenu:")) {
      const keyId = data.slice("key:renewmenu:".length);
      await answerCallback(cq.id);
      const v = buildRenewPickerView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("key:renew:")) {
      const parts = data.split(":");
      const keyId = parts[2] || "";
      const plan = keyStore.normalizePlan(parts[3] || "");
      if (!keyId || !plan) {
        await answerCallback(cq.id, "Invalid renew action", true);
        return;
      }
      const updated = await keyStore.renewKey(keyId, plan);
      await answerCallback(
        cq.id,
        updated ? `\u2705 Renewed (${SUBSCRIPTION_PLANS[plan].label})` : "\u274C Key not found"
      );
      const v = buildKeyDetailView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("key:resetquota:")) {
      const keyId = data.slice("key:resetquota:".length);
      const rec = keyStore.resetDailyQuota(keyId);
      await answerCallback(cq.id, rec ? "\u267B\uFE0F Today Quota Reset to 0!" : "\u274C Key not found");
      const v = buildKeyDetailView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("key:boostquota:")) {
      const keyId = data.slice("key:boostquota:".length);
      const existing = keyStore.findByIdOrPrefix(keyId);
      if (!existing) {
        await answerCallback(cq.id, "\u274C Key not found", true);
        return;
      }
      if (existing.dailyLimit === 0) {
        const nextMin = existing.minuteLimit === 0 ? 0 : Math.min(1e4, existing.minuteLimit + 100);
        await keyStore.updateKeyQuota(existing.id, 0, nextMin);
        await answerCallback(cq.id, `\u{1F680} Unlimited + ${nextMin === 0 ? "Unlimited" : `${nextMin}/min`}!`);
      } else {
        const nextMin = Math.max(180, existing.minuteLimit);
        await keyStore.updateKeyQuota(existing.id, 0, nextMin);
        await answerCallback(cq.id, `\u267E\uFE0F Set Unlimited/day \xB7 ${nextMin}/min!`);
      }
      const v = buildKeyDetailView(existing.id);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("key:delask:")) {
      const keyId = data.slice("key:delask:".length);
      await answerCallback(cq.id);
      const v = buildDeleteConfirmView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("key:delconfirm:")) {
      const keyId = data.slice("key:delconfirm:".length);
      const ok = await keyStore.deleteKey(keyId);
      await answerCallback(cq.id, ok ? "\u{1F5D1}\uFE0F Key Deleted Permanently" : "\u274C Key not found");
      const v = buildKeysListView(0, false);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }
    await answerCallback(cq.id);
  }
  async function handleUpdate(update) {
    await keyStore.refreshFromCloudIfStale(true, 2e3);
    if (update?.callback_query) {
      await handleCallbackQuery(update.callback_query);
      return;
    }
    const msg = update?.message;
    if (!msg || typeof msg.text !== "string" || !msg.from) return;
    if (msg.text.length > 4096) return;
    status.updatesHandled += 1;
    const fromId = String(msg.from.id);
    if (!isAuthorizedAdmin(msg.from.id)) {
      await sendTelegramMessage(
        msg.chat.id,
        `\u26D4 Access Denied.
Your Telegram ID: <code>${escapeHtml(fromId)}</code>
Add this ID to <code>TELEGRAM_ADMIN_IDS</code> on the server.`
      );
      return;
    }
    const trimmedText = msg.text.trim();
    const wizard = pendingWizards.get(fromId);
    if (wizard && !trimmedText.startsWith("/")) {
      pendingWizards.delete(fromId);
      if (wizard.expiresAt > Date.now()) {
        const tokens = trimmedText.split(/\s+/);
        const label = tokens[0] || "Client Key";
        const lockRaw = tokens[1] || "";
        const { allowedDomains, allowedPackages } = parseOptionalLock(lockRaw);
        try {
          const { rawKey, record } = await keyStore.createKey({
            label,
            plan: wizard.plan,
            allowedDomains,
            allowedPackages
          });
          const v = buildCreatedKeyView(rawKey, record);
          await sendTelegramMessage(msg.chat.id, v.text, v.markup);
        } catch (err) {
          await sendTelegramMessage(
            msg.chat.id,
            `\u274C Failed: ${escapeHtml(err?.message || "error")}`,
            buildMainMenuView().markup
          );
        }
        return;
      }
    }
    const parts = trimmedText.split(/\s+/);
    const cmd = parts[0].toLowerCase().split("@")[0];
    const args = parts.slice(1);
    if (cmd === "/start" || cmd === "/menu") {
      pendingWizards.delete(fromId);
      const v = buildMainMenuView();
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }
    if (cmd === "/help") {
      pendingWizards.delete(fromId);
      const v = buildHelpView();
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }
    if (cmd === "/endpoints" || cmd === "/docs" || cmd === "/api") {
      pendingWizards.delete(fromId);
      const v = buildEndpointsCategoryView("core");
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }
    if (cmd === "/trial1h" || cmd === "/trial24h" || cmd === "/1h" || cmd === "/24h") {
      pendingWizards.delete(fromId);
      const plan = cmd === "/trial1h" || cmd === "/1h" ? "trial1h" : "trial24h";
      const label = args[0] || `${plan === "trial1h" ? "Demo1H" : "Trial24H"}-${crypto4.randomBytes(2).toString("hex").toUpperCase()}`;
      const lockRaw = args[1] || "";
      const { allowedDomains, allowedPackages } = parseOptionalLock(lockRaw);
      try {
        const { rawKey, record } = await keyStore.createKey({ label, plan, allowedDomains, allowedPackages });
        const v = buildCreatedKeyView(rawKey, record);
        await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      } catch (err) {
        await sendTelegramMessage(msg.chat.id, `\u274C Failed: ${escapeHtml(err?.message || "error")}`);
      }
      return;
    }
    if (cmd === "/expiring") {
      pendingWizards.delete(fromId);
      const v = buildExpiringSoonView();
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }
    if (cmd === "/cleanexpired") {
      pendingWizards.delete(fromId);
      const removed = await keyStore.purgeExpiredKeys();
      await sendTelegramMessage(
        msg.chat.id,
        removed > 0 ? `\u{1F9F9} <b>${removed}\u099F\u09BF Expired Key</b> \u09A1\u09BF\u09B2\u09BF\u099F \u0995\u09B0\u09BE \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964` : "\u2705 \u0995\u09CB\u09A8\u09CB Expired Key \u09A8\u09C7\u0987\u0964",
        buildMainMenuView().markup
      );
      return;
    }
    if (cmd === "/quota") {
      pendingWizards.delete(fromId);
      const targetId = args[0] || "";
      const rawDaily = (args[1] || "").trim().toLowerCase();
      const dailyNum = rawDaily === "unlimited" || rawDaily === "0" ? 0 : parseInt(rawDaily, 10);
      const rawMin = (args[2] || "").trim().toLowerCase();
      const minNum = rawMin ? rawMin === "unlimited" || rawMin === "0" ? 0 : parseInt(rawMin, 10) : void 0;
      if (!targetId || !Number.isFinite(dailyNum) || dailyNum !== 0 && dailyNum < 50) {
        await sendTelegramMessage(
          msg.chat.id,
          "Usage: <code>/quota &lt;key_id&gt; unlimited [minuteLimit]</code> or <code>/quota &lt;key_id&gt; 50000 180</code>"
        );
        return;
      }
      const updated = await keyStore.updateKeyQuota(targetId, dailyNum, minNum);
      if (!updated) {
        await sendTelegramMessage(msg.chat.id, "\u274C Key not found.");
        return;
      }
      const v = buildKeyDetailView(updated.id);
      await sendTelegramMessage(msg.chat.id, `\u{1F4C8} Quota Updated!

${v.text}`, v.markup);
      return;
    }
    if (cmd === "/newkey") {
      pendingWizards.delete(fromId);
      const label = args[0];
      if (!label) {
        const v = buildPlanPickerView();
        await sendTelegramMessage(msg.chat.id, v.text, v.markup);
        return;
      }
      const planRaw = args[1] || "1m";
      const lockRaw = args[2] || "";
      const plan = keyStore.normalizePlan(planRaw);
      if (!plan) {
        await sendTelegramMessage(
          msg.chat.id,
          `\u274C Unknown plan: <code>${escapeHtml(planRaw)}</code>`,
          buildPlanPickerView().markup
        );
        return;
      }
      const { allowedDomains, allowedPackages } = parseOptionalLock(lockRaw);
      try {
        const { rawKey, record } = await keyStore.createKey({
          label,
          plan,
          allowedDomains,
          allowedPackages
        });
        const v = buildCreatedKeyView(rawKey, record);
        await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      } catch (err) {
        await sendTelegramMessage(
          msg.chat.id,
          `\u274C Failed: ${escapeHtml(err?.message || "error")}`
        );
      }
      return;
    }
    if (cmd === "/renew") {
      const target = args[0];
      const plan = keyStore.normalizePlan(args[1] || "1m");
      if (!target || !plan) {
        const v2 = buildKeysListView(0, true);
        await sendTelegramMessage(msg.chat.id, v2.text, v2.markup);
        return;
      }
      const updated = await keyStore.renewKey(target, plan);
      if (!updated) {
        await sendTelegramMessage(
          msg.chat.id,
          `\u274C Key not found: <code>${escapeHtml(target)}</code>`
        );
        return;
      }
      const v = buildKeyDetailView(updated.id);
      await sendTelegramMessage(
        msg.chat.id,
        `\u2705 Renewed <b>${escapeHtml(updated.label)}</b> to <b>${SUBSCRIPTION_PLANS[updated.plan].label}</b>!

${v.text}`,
        v.markup
      );
      return;
    }
    if (cmd === "/ban" || cmd === "/pause") {
      if (!args[0]) {
        const v2 = buildKeysListView(0, true);
        await sendTelegramMessage(msg.chat.id, v2.text, v2.markup);
        return;
      }
      const updated = await keyStore.setKeyStatus(args[0], "paused");
      if (!updated) {
        await sendTelegramMessage(msg.chat.id, "\u274C Key not found.");
        return;
      }
      const v = buildKeyDetailView(updated.id);
      await sendTelegramMessage(msg.chat.id, `\u26D4 Paused!

${v.text}`, v.markup);
      return;
    }
    if (cmd === "/unban" || cmd === "/activate") {
      if (!args[0]) {
        const v2 = buildKeysListView(0, true);
        await sendTelegramMessage(msg.chat.id, v2.text, v2.markup);
        return;
      }
      const updated = await keyStore.setKeyStatus(args[0], "active");
      if (!updated) {
        await sendTelegramMessage(msg.chat.id, "\u274C Key not found.");
        return;
      }
      const v = buildKeyDetailView(updated.id);
      await sendTelegramMessage(msg.chat.id, `\u2705 Activated!

${v.text}`, v.markup);
      return;
    }
    if (cmd === "/delkey") {
      if (!args[0]) {
        const v2 = buildKeysListView(0, true);
        await sendTelegramMessage(msg.chat.id, v2.text, v2.markup);
        return;
      }
      const ok = await keyStore.deleteKey(args[0]);
      const v = buildKeysListView(0, false);
      await sendTelegramMessage(
        msg.chat.id,
        ok ? `\u{1F5D1}\uFE0F Key deleted permanently.

${v.text}` : "\u274C Key not found.",
        ok ? v.markup : void 0
      );
      return;
    }
    if (cmd === "/keys") {
      const v = buildKeysListView(0, false);
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }
    if (cmd === "/stats") {
      const v = buildStatsView();
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }
    if (cmd === "/health") {
      const summary = await hooks.getLiveHealthSummary();
      const markup = {
        inline_keyboard: [
          [
            { text: "\u{1F504} Re-check Health", callback_data: "menu:health", style: "success" },
            { text: "\u{1F3E0} Main Menu", callback_data: "menu:home", style: "danger" }
          ]
        ]
      };
      await sendTelegramMessage(msg.chat.id, summary, markup);
      return;
    }
  }
  app.post("/api/telegram/webhook", async (req, res) => {
    if (!token) {
      res.status(503).json({ ok: false, error: "Telegram bot token not configured." });
      return;
    }
    if (effectiveWebhookSecret) {
      const got = String(req.headers["x-telegram-bot-api-secret-token"] || "");
      const a = crypto4.createHash("sha256").update(got).digest();
      const b = crypto4.createHash("sha256").update(effectiveWebhookSecret).digest();
      if (!crypto4.timingSafeEqual(a, b)) {
        res.status(403).json({ ok: false, error: "Invalid webhook secret." });
        return;
      }
    }
    if (process.env.VERCEL) {
      try {
        await handleUpdate(req.body);
      } catch (err) {
        console.warn("[TelegramBot] handleUpdate error:", err?.message || err);
      }
      res.json({ ok: true });
      return;
    }
    res.json({ ok: true });
    void handleUpdate(req.body).catch((err) => {
      console.warn("[TelegramBot] handleUpdate error:", err?.message || err);
    });
  });
  async function syncWebhook() {
    if (!token) {
      status.lastSyncOk = false;
      status.lastError = "TELEGRAM_BOT_TOKEN is not set";
      return { ok: false, mode: "disabled", detail: status.lastError };
    }
    const me = await callTelegramApi(
      "getMe",
      void 0,
      8e3
    );
    if (!me.ok) {
      status.lastSyncOk = false;
      status.lastSyncAt = Date.now();
      status.lastError = `getMe failed: ${me.description || "invalid token"}`;
      console.error(`[TelegramBot] ${status.lastError}`);
      return { ok: false, mode: status.mode, detail: status.lastError };
    }
    status.botUsername = me.result?.username || me.result?.first_name || "unknown";
    void callTelegramApi(
      "setMyCommands",
      {
        commands: [
          { command: "start", description: "\u{1F3AC} Open Button Control Panel" },
          { command: "trial1h", description: "\u26A1 Instant 1-Hour Demo Key" },
          { command: "trial24h", description: "\u23F1\uFE0F Instant 24-Hour Trial Key" },
          { command: "endpoints", description: "\u{1F4E1} All 25 API Endpoints & Docs" },
          { command: "newkey", description: "\u2795 Create Custom API Key" },
          { command: "keys", description: "\u{1F511} Manage All API Keys" },
          { command: "expiring", description: "\u23F3 Keys Expiring in 24h" },
          { command: "cleanexpired", description: "\u{1F9F9} Clean Expired Trial Keys" },
          { command: "stats", description: "\u{1F4CA} Server & Quota Stats" },
          { command: "health", description: "\u{1FA7A} Live Upstream Health" },
          { command: "help", description: "\u{1F4D6} All Commands" }
        ]
      },
      6e3
    ).catch(() => {
    });
    if (externalUrl.startsWith("https://")) {
      const webhookUrl = `${externalUrl}/api/telegram/webhook`;
      status.mode = "webhook";
      status.webhookUrl = webhookUrl;
      const setRes = await callTelegramApi(
        "setWebhook",
        {
          url: webhookUrl,
          ...effectiveWebhookSecret ? { secret_token: effectiveWebhookSecret } : {},
          // IMPORTANT: include callback_query so inline buttons work!
          allowed_updates: ["message", "callback_query"],
          // Keep pending updates so /start sent during Render cold start is NOT discarded!
          drop_pending_updates: false
        },
        1e4
      );
      status.lastSyncAt = Date.now();
      if (setRes.ok) {
        status.lastSyncOk = true;
        status.lastError = null;
        console.log(
          `[TelegramBot] Ready as @${status.botUsername} in WEBHOOK mode -> ${webhookUrl} (admins: ${adminIds.size})`
        );
        return { ok: true, mode: "webhook", detail: `Webhook active at ${webhookUrl}` };
      }
      status.lastSyncOk = false;
      status.lastError = `setWebhook failed: ${setRes.description || "unknown error"}`;
      console.error(`[TelegramBot] ${status.lastError}`);
      return { ok: false, mode: "webhook", detail: status.lastError };
    }
    status.mode = "polling";
    status.webhookUrl = null;
    const delRes = await callTelegramApi("deleteWebhook", { drop_pending_updates: false }, 8e3);
    status.lastSyncAt = Date.now();
    status.lastSyncOk = delRes.ok;
    status.lastError = delRes.ok ? null : `deleteWebhook warning: ${delRes.description || "error"}`;
    console.log(
      `[TelegramBot] Ready as @${status.botUsername} in LONG POLLING mode (admins: ${adminIds.size})`
    );
    return { ok: true, mode: "polling", detail: "Long polling active" };
  }
  function start() {
    if (started) return;
    started = true;
    if (!token) {
      console.log("[TelegramBot] Disabled (TELEGRAM_BOT_TOKEN not set).");
      return;
    }
    if (adminIds.size === 0) {
      console.warn(
        "[TelegramBot] TELEGRAM_ADMIN_IDS is empty. Bot will start and reply with your numeric Telegram ID so you can add it."
      );
    }
    const bootstrap = async (attempt = 1) => {
      const res = await syncWebhook();
      if (!res.ok && attempt < 3) {
        setTimeout(() => void bootstrap(attempt + 1), attempt * 6e3).unref();
        return;
      }
      if (res.mode === "polling" && res.ok) {
        if (process.env.VERCEL) return;
        let offset = 0;
        const poll = async () => {
          try {
            const resp = await callTelegramApi(
              `getUpdates?timeout=25&offset=${offset}&allowed_updates=${encodeURIComponent(JSON.stringify(["message", "callback_query"]))}`,
              void 0,
              32e3
            );
            if (resp.ok && Array.isArray(resp.result)) {
              for (const upd of resp.result) {
                offset = Math.max(offset, upd.update_id + 1);
                await handleUpdate(upd);
              }
            } else if (!resp.ok && resp.description) {
              status.lastError = resp.description;
              if (resp.status === 409) {
                await callTelegramApi("deleteWebhook", { drop_pending_updates: false }, 8e3);
              }
            }
          } catch {
          }
          setTimeout(() => void poll(), 1500).unref();
        };
        setTimeout(() => void poll(), 1e3).unref();
      }
    };
    setTimeout(() => void bootstrap(1), 1500).unref();
  }
  return {
    start,
    syncWebhook,
    getStatus: () => ({ ...status })
  };
}

// server.ts
var __dirname = typeof import.meta?.url === "string" && import.meta.url ? path2.dirname(fileURLToPath(import.meta.url)) : process.cwd();
process.on("uncaughtException", (err) => {
  console.error("Uncaught exception (kept server alive):", err?.message || err);
});
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection (kept server alive):", reason);
});
var SERVER_NODES = [
  { id: "node-moviebox", name: "CinePulse HD", region: "CinePulse Global 4K/1080p Cloud", origin: "https://h5-api.aoneroom.com" },
  { id: "node-mlbd", name: "CinePulse Bangla & South Hub", region: "CinePulse Direct BD/Cloud", origin: "https://gajmj5.movielinkbd.cx" }
];
function getCustomMovieLinkBdOrigin() {
  const raw = String(process.env.MLBD_CUSTOM_ORIGIN || "").trim().replace(/\/+$/, "");
  return /^https?:\/\/[a-z0-9.-]+/i.test(raw) ? raw : "";
}
var activeMovieLinkBdOrigin = getCustomMovieLinkBdOrigin() || "https://gajmj5.movielinkbd.cx";
var MOVIELINKBD_DISCOVERY_HUBS = [
  "https://gajmj5.movielinkbd.cx/",
  "https://movielinkbd.cx/",
  "https://movielinkbd.at/",
  "https://movielinkbd.com/",
  "https://movielinkbd.one/",
  "https://movielinkbd.work/",
  "https://movielinkbd.shop/",
  "https://movielinkbd.to/",
  "https://movielinkbd.li/",
  "https://movielinkbd.co/"
];
var lastMlbdDiscoveryAt = 0;
function getMirrorNodes() {
  const custom = getCustomMovieLinkBdOrigin();
  const primary = custom || activeMovieLinkBdOrigin;
  const nodes = [
    {
      id: "node-mlbd",
      name: "CinePulse Bangla & South Hub",
      region: "CinePulse Direct BD/Cloud",
      origin: primary
    }
  ];
  if (custom && activeMovieLinkBdOrigin && activeMovieLinkBdOrigin !== custom) {
    nodes.push({
      id: "node-mlbd-discovered",
      name: "CinePulse Bangla Auto-Mirror",
      region: "CinePulse Auto-Discovery",
      origin: activeMovieLinkBdOrigin
    });
  }
  nodes.push({
    id: "node-mlbd-fallback",
    name: "CinePulse Bangla Mirror",
    region: "CinePulse Mirror Gateway",
    origin: "https://movielinkbd.at"
  });
  return nodes;
}
async function discoverActiveMovieLinkBdOrigin(force = false) {
  const custom = getCustomMovieLinkBdOrigin();
  if (custom) {
    activeMovieLinkBdOrigin = custom;
    SERVER_NODES[1].origin = custom;
    return custom;
  }
  if (!force && Date.now() - lastMlbdDiscoveryAt < 10 * 6e4) {
    return activeMovieLinkBdOrigin;
  }
  lastMlbdDiscoveryAt = Date.now();
  const rootHubHosts = new Set(
    MOVIELINKBD_DISCOVERY_HUBS.map((u) => {
      try {
        return new URL(u).hostname.toLowerCase();
      } catch {
        return "";
      }
    }).filter(Boolean)
  );
  for (const hubUrl of MOVIELINKBD_DISCOVERY_HUBS) {
    try {
      const res = await fetch(hubUrl, {
        redirect: "follow",
        signal: AbortSignal.timeout(4500),
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
        }
      });
      if (res.ok) {
        const finalHost = new URL(res.url || hubUrl);
        const hostLower = finalHost.hostname.toLowerCase();
        if (/movielinkbd\.[a-z]{2,10}$/i.test(hostLower) && !rootHubHosts.has(hostLower)) {
          activeMovieLinkBdOrigin = finalHost.origin;
          SERVER_NODES[1].origin = activeMovieLinkBdOrigin;
          return activeMovieLinkBdOrigin;
        }
        const html = await res.text();
        if (!rootHubHosts.has(hostLower) && /class=["']movie-card["']/i.test(html)) {
          activeMovieLinkBdOrigin = finalHost.origin;
          SERVER_NODES[1].origin = activeMovieLinkBdOrigin;
          return activeMovieLinkBdOrigin;
        }
        const linkMatch = html.match(/https:\/\/[a-z0-9-]+\.movielinkbd\.[a-z]{2,10}/i);
        if (linkMatch?.[0]) {
          activeMovieLinkBdOrigin = linkMatch[0];
          SERVER_NODES[1].origin = activeMovieLinkBdOrigin;
          return activeMovieLinkBdOrigin;
        }
      }
    } catch {
    }
  }
  return activeMovieLinkBdOrigin;
}
var MOVIEBOX_ORIGIN = "https://movie-box.co";
var MOVIEBOX_API_ORIGIN = "https://movie-box.co";
var MOVIEBOX_FALLBACK_API_ORIGIN = "https://h5-api.aoneroom.com";
var FFMPEG_BIN = fs2.existsSync("/usr/bin/ffmpeg") ? "/usr/bin/ffmpeg" : fs2.existsSync("/usr/local/bin/ffmpeg") ? "/usr/local/bin/ffmpeg" : "ffmpeg";
function pruneCacheMap(map, maxEntries) {
  if (map.size <= maxEntries) return;
  const excess = map.size - maxEntries;
  let removed = 0;
  for (const key of map.keys()) {
    map.delete(key);
    removed++;
    if (removed >= excess) break;
  }
}
function sweepExpiredCacheMap(map) {
  const now = Date.now();
  for (const [key, entry] of map.entries()) {
    if (!entry || entry.expiresAt <= now) {
      map.delete(key);
    }
  }
}
var catalogCache = /* @__PURE__ */ new Map();
var detailCache = /* @__PURE__ */ new Map();
var detailTitleCache = /* @__PURE__ */ new Map();
var imdbIdCache = /* @__PURE__ */ new Map();
var healthCache = null;
var mirrorHtmlCache = /* @__PURE__ */ new Map();
var inFlightMirrorMap = /* @__PURE__ */ new Map();
function sortSourcesFastestFirst(sources) {
  if (!Array.isArray(sources) || sources.length <= 1) return sources || [];
  const score = (src) => {
    const isEmbed = src.type === "embed" || /abyssplayer\.com|abysscdn\.com|vidsrc|multiembed|autoembed/i.test(`${src.url || ""} ${src.id || ""}`);
    if (isEmbed) return 400;
    const isMovieBox = src.id?.startsWith("mb-") || /\/api\/mb-stream|\/api\/mb-ep-stream/i.test(src.url || "");
    if (isMovieBox) {
      const baseMb = 4500;
      const sizeMatch = (src.name || "").match(/(\d+)\s*MB/i);
      const sizeMb = sizeMatch ? parseInt(sizeMatch[1], 10) : 0;
      const isHeavyFile = sizeMb > 350;
      if (src.quality === 720) return baseMb + 140;
      if (src.quality === 480) return baseMb + 135;
      if (src.quality === 360) return baseMb + 125;
      if (src.quality === 1080) return isHeavyFile ? baseMb + 80 : baseMb + 130;
      return baseMb + 100;
    }
    const isHevc = /\b(hevc|h\.?265|x265|10bit|av1)\b/i.test(`${src.name} ${src.qualityLabel}`);
    const isBestHeavy = /best\s*quality/i.test(src.qualityLabel || "");
    let s = isHevc ? 1400 : 3e3;
    if (isBestHeavy) s -= 250;
    if (src.quality >= 360 && src.quality <= 576) s += 650;
    else if (src.quality === 720) s += 550;
    else if (src.quality === 1080) s += 400;
    else s += 150;
    return s;
  };
  return [...sources].sort((a, b) => score(b) - score(a));
}
function storeDetailInCaches(itemPath, det, expiresAt) {
  if (!det || typeof det !== "object") return;
  const safeExpiresAt = Math.min(expiresAt, Date.now() + 12 * 6e4);
  if (Array.isArray(det.episodes)) {
    for (const ep of det.episodes) {
      if (Array.isArray(ep.sources)) {
        ep.sources = sortSourcesFastestFirst(ep.sources);
      }
    }
  }
  if (itemPath) {
    pruneCacheMap(detailCache, 50);
    detailCache.set(itemPath, { data: det, expiresAt: safeExpiresAt });
  }
  if (det.title && det.episodes?.length && !itemPath) {
    pruneCacheMap(detailTitleCache, 50);
    const canon = getCanonicalTitleKey(det.title);
    if (canon) detailTitleCache.set(canon, { data: det, expiresAt: safeExpiresAt });
  }
}
function findCachedDetailByPathOrTitle(itemPath, rawTitle = "") {
  const now = Date.now();
  if (itemPath) {
    const hit = detailCache.get(itemPath);
    if (hit && hit.expiresAt > now && hit.data?.episodes?.length) {
      return hit.data;
    }
    return null;
  }
  if (rawTitle) {
    const canon = getCanonicalTitleKey(rawTitle);
    const byCanon = canon ? detailTitleCache.get(canon) : void 0;
    if (byCanon && byCanon.expiresAt > now && byCanon.data?.episodes?.length) return byCanon.data;
  }
  return null;
}
var movieRequestsStore = [
  {
    id: "req-1",
    title: "Pushpa 2: The Rule (2025) [Bangla Dubbed 4K]",
    type: "MOVIE",
    language: "Bangla Dubbed",
    notes: "Full HD 1080p Dual Audio version",
    status: "Processing",
    createdAt: Date.now() - 36e5 * 5
  },
  {
    id: "req-2",
    title: "Solo Leveling Season 2 [Hindi + Japanese Dual Audio]",
    type: "ANIME",
    language: "Dual Audio",
    notes: "All episodes 1080p WEB-DL",
    status: "Queued",
    createdAt: Date.now() - 36e5 * 2
  }
];
var customBroadcastNotifications = [];
function formatMovieBoxStyleNotification(item, idx, category, now) {
  const cleanTitle = item.title.replace(/\s*\((?:19|20)\d{2}\)\s*/g, " ").replace(/\s+/g, " ").trim();
  const rawDesc = String(item.description || "").trim();
  const isSeriesOrAnime = item.typeBadge === "SERIES" || item.typeBadge === "ANIME" || item.typeBadge === "DRAMA" || Boolean(item.episodePill);
  const ratingNum = parseFloat(item.rating || "8.7") || 8.7;
  let headline = "";
  const pattern = idx % 4;
  if (isSeriesOrAnime && pattern === 0) {
    headline = `${cleanTitle} is back\u2014what will happen next?`;
  } else if (isSeriesOrAnime && pattern === 1) {
    headline = `\u201C${cleanTitle}\u201D is heating up\u2014tap to find out what happens next!`;
  } else if (rawDesc && pattern === 2) {
    const snippet = rawDesc.length > 68 ? `${rawDesc.slice(0, 65).trim()}...` : rawDesc;
    headline = `${cleanTitle}: ${snippet}`;
  } else if (isSeriesOrAnime) {
    headline = `\u201C${cleanTitle}\u201D new episodes are streaming\u2014tap to watch now!`;
  } else if (rawDesc) {
    const snippet = rawDesc.length > 68 ? `${rawDesc.slice(0, 65).trim()}...` : rawDesc;
    headline = `${cleanTitle}: ${snippet}`;
  } else {
    headline = `\u201C${cleanTitle}\u201D is now streaming in Full HD\u2014tap to watch!`;
  }
  const fullSynopsis = rawDesc ? `${cleanTitle}: ${rawDesc}` : `${cleanTitle}: Stream in ${item.language || "Multi Audio"} \u2022 ${item.quality || "1080p HD"} \u2022 \u2605 ${ratingNum.toFixed(1)} (${item.sportGenre || item.typeBadge || "Cinema"}).`;
  const minsList = [12, 23, 35, 43, 58, 75, 95, 120, 165, 210, 260, 320];
  const mins = minsList[idx % minsList.length];
  const timeBadge = mins < 60 ? `${mins} min ago` : `${Math.floor(mins / 60)} hr ${mins % 60 > 0 ? `${mins % 60} min ` : ""}ago`;
  return {
    id: `notif-${category === "NEW_UPLOAD" ? "new" : "pop"}-${item.id}`,
    category,
    badgeText: timeBadge,
    headlineBn: headline,
    subtitleBn: fullSynopsis,
    movie: item,
    createdAt: Math.max(now - mins * 6e4, now - 24 * 36e5),
    ratingScore: ratingNum
  };
}
function buildGlobalNotifications() {
  const now = Date.now();
  const pool = [];
  const seenPaths = /* @__PURE__ */ new Set();
  const seenTitles = /* @__PURE__ */ new Set();
  for (const sec of cachedMovieBoxHomeSections) {
    if (!Array.isArray(sec.subjects)) continue;
    for (let idx = 0; idx < sec.subjects.length; idx++) {
      const card = mapMovieBoxItemToCard(sec.subjects[idx], idx);
      if (!card || card.isAdult) continue;
      const item = normalizeMovieCardItem(card, now);
      const tKey = item.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, "");
      if (!item.path || seenPaths.has(item.path) || tKey && seenTitles.has(tKey)) continue;
      seenPaths.add(item.path);
      if (tKey) seenTitles.add(tKey);
      pool.push(item);
    }
  }
  for (const [key, entry] of catalogCache.entries()) {
    if (key.includes("adult18plus")) continue;
    for (const rawItem of entry.data.items.slice(0, 24)) {
      if (rawItem.isAdult) continue;
      const item = normalizeMovieCardItem(rawItem, now);
      const tKey = item.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, "");
      if (!item.path || seenPaths.has(item.path) || tKey && seenTitles.has(tKey)) continue;
      seenPaths.add(item.path);
      if (tKey) seenTitles.add(tKey);
      pool.push(item);
    }
  }
  if (pool.length < 10) {
    for (const rawItem of INITIAL_FALLBACK_MOVIES["/"] || []) {
      if (rawItem.isAdult) continue;
      const item = normalizeMovieCardItem(rawItem, now);
      const tKey = item.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, "");
      if (!item.path || seenPaths.has(item.path) || tKey && seenTitles.has(tKey)) continue;
      seenPaths.add(item.path);
      if (tKey) seenTitles.add(tKey);
      pool.push(item);
    }
  }
  const withDesc = pool.filter((i) => Boolean(i.description));
  const withoutDesc = pool.filter((i) => !i.description);
  const orderedPool = [...withDesc, ...withoutDesc];
  const recentUploads = sortItemsByRecentUpload(orderedPool, now).slice(0, 14);
  const topRatedPopular = sortItemsByHighRating(orderedPool, now).slice(0, 14);
  const notifications = [...customBroadcastNotifications];
  const notifSeen = new Set(notifications.map((n) => n.movie.path));
  const maxLen = Math.max(recentUploads.length, topRatedPopular.length);
  let notifIdx = 0;
  for (let i = 0; i < maxLen; i++) {
    const newItem = recentUploads[i];
    if (newItem && !notifSeen.has(newItem.path)) {
      notifSeen.add(newItem.path);
      notifications.push(
        formatMovieBoxStyleNotification(newItem, notifIdx++, "NEW_UPLOAD", now)
      );
    }
    const popItem = topRatedPopular[i];
    if (popItem && !notifSeen.has(popItem.path)) {
      notifSeen.add(popItem.path);
      notifications.push(
        formatMovieBoxStyleNotification(popItem, notifIdx++, "TOP_RATED_POPULAR", now)
      );
    }
  }
  return notifications.slice(0, 28);
}
var CINEPULSE_AES_KEY = crypto5.createHash("sha256").update("CinePulse_AES256_Master_Key_v4_9x7A2mK8pQ4wL1zR6vN3jH5bT0yF").digest();
var SHIELD_SECRET = "CP_SHIELD_v4_9x7A2mK8pQ4wL1zR6vN3jH5bT0yF";
function computeServerShieldSignature(pathAndQuery, timestampStr) {
  const cleanPath = (pathAndQuery || "/").split("#")[0];
  const raw = `${timestampStr}::${cleanPath}::${SHIELD_SECRET}`;
  let h1 = 2166136261 >>> 0;
  let h2 = 16777619 >>> 0;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 16777619) >>> 0;
    h2 ^= c + (i & 255);
    h2 = Math.imul(h2, 2246822507) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}
function encryptServerApiPayload(payloadObj) {
  const cloned = cloakPayloadDeep(JSON.parse(JSON.stringify(payloadObj)));
  const jsonText = JSON.stringify(cloned);
  const plainBuf = Buffer.from(jsonText, "utf8");
  const nonce = crypto5.randomBytes(6).toString("hex");
  const keyStr = `${SHIELD_SECRET}::${nonce}`;
  const keyBytes = Buffer.from(keyStr, "utf8");
  const kLen = keyBytes.length;
  let state = 1513922071 >>> 0;
  for (let i = 0; i < kLen; i++) {
    state = Math.imul(state ^ keyBytes[i], 1664525) + 1013904223 >>> 0;
  }
  const outBuf = Buffer.allocUnsafe(plainBuf.length);
  for (let i = 0; i < plainBuf.length; i++) {
    state = Math.imul(state, 1664525) + 1013904223 >>> 0;
    const mask = (state >>> 16 ^ keyBytes[i % kLen] ^ i & 255) & 255;
    outBuf[i] = plainBuf[i] ^ mask;
  }
  return {
    _s: 1,
    n: nonce,
    d: outBuf.toString("base64")
  };
}
function encodeGatewayToken(rawUrl) {
  if (!rawUrl) return "";
  try {
    const iv = crypto5.createHash("md5").update(`${rawUrl}::cp_iv_v4`).digest().subarray(0, 12);
    const cipher = crypto5.createCipheriv("aes-256-gcm", CINEPULSE_AES_KEY, iv);
    const encrypted = Buffer.concat([cipher.update(rawUrl, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `cp1.${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
  } catch {
    return Buffer.from(rawUrl, "utf8").toString("base64url");
  }
}
function encodeGatewayUrl(rawUrl) {
  if (!rawUrl) return "";
  return `/api/go?t=${encodeGatewayToken(rawUrl)}`;
}
function decodeGatewayToken(token) {
  if (!token) return "";
  try {
    const trimmed = token.trim();
    if (trimmed.startsWith("cp1.")) {
      const parts = trimmed.split(".");
      if (parts.length === 4) {
        const iv = Buffer.from(parts[1], "base64url");
        const tag = Buffer.from(parts[2], "base64url");
        const encrypted = Buffer.from(parts[3], "base64url");
        const decipher = crypto5.createDecipheriv("aes-256-gcm", CINEPULSE_AES_KEY, iv);
        decipher.setAuthTag(tag);
        const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
        return decrypted.toString("utf8");
      }
    }
    return Buffer.from(trimmed, "base64url").toString("utf8");
  } catch {
    return "";
  }
}
function sanitizeBrandText(input) {
  if (!input) return "";
  return input.replace(/https?:\/\/[^\s"'<>]*movielinkbd[^\s"'<>]*/gi, "").replace(/\b[a-z0-9-]*\.?movielinkbd\.[a-z]{2,6}\b/gi, "CinePulse").replace(/movielinkbd|nexaflox/gi, "CinePulse").replace(/movie\s*link\s*bd/gi, "CinePulse").replace(/\bmlbd\b/gi, "CP").replace(/\s*watch\s+online\s+and\s+download\s*(?:["“”']?web-dl["“”']?|["“”']?hdtc["“”']?|["“”']?hd["“”']?|["“”']?4k["“”']?)?\s*…?/gi, "").replace(/\s*watch\s+online\s*…?/gi, "").replace(/\s*[“”"'](?:web(?:-?dl|rip)?|hdtc|hdts|4k|hd)[^"”]*[”"']?\s*…?\s*$/gi, "").replace(/\s+[–—-]\s*$/g, "").replace(/\s{2,}/g, " ").trim();
}
function decodeMlbdCipher(base64Str, hexSeed, rounds) {
  try {
    let x = parseInt(hexSeed, 16) >>> 0;
    for (let i = 0; i < rounds; i++) {
      x = Math.imul(x, 1103515245) + 12345 >>> 0;
    }
    const raw = Buffer.from(base64Str.trim(), "base64");
    const out = Buffer.alloc(raw.length);
    for (let j = 0; j < raw.length; j++) {
      x = Math.imul(x, 1103515245) + 12345 >>> 0;
      out[j] = raw[j] ^ x >>> 16 & 255;
    }
    return out.toString("utf8");
  } catch {
    return "";
  }
}
function decodeHtmlEntities(str) {
  const cleaned = (str || "").replace(/&ndash;|&#8211;/g, "\u2013").replace(/&mdash;|&#8212;/g, "\u2014").replace(/&#039;|&#8217;/g, "'").replace(/&quot;|&#8220;|&#8221;/g, '"').replace(/&amp;|&#038;/g, "&").replace(/&bull;|&#8226;/g, "\u2022").replace(/&#8230;|&hellip;/g, "").replace(/&nbsp;/g, " ").replace(/<[^>]+>/g, "").trim();
  return sanitizeBrandText(cleaned);
}
function getOrderedNodes(preferredNodeId) {
  const nodes = getMirrorNodes();
  if (!preferredNodeId || preferredNodeId === "node-moviebox") return nodes;
  const preferred = nodes.find((n) => n.id === preferredNodeId);
  if (!preferred) return nodes;
  return [preferred, ...nodes.filter((n) => n.id !== preferredNodeId)];
}
var mlbdCloudflareBlockedUntil = 0;
async function fetchFromMirrors(targetPath, preferredNodeId) {
  const cleanPath = targetPath.startsWith("http") ? new URL(targetPath).pathname + new URL(targetPath).search : targetPath.startsWith("/") ? targetPath : `/${targetPath}`;
  const customOrigin = getCustomMovieLinkBdOrigin();
  if (!customOrigin && mlbdCloudflareBlockedUntil > Date.now()) {
    throw new Error("MovieLinkBD mirror temporarily behind Cloudflare challenge");
  }
  const orderedNodes = getOrderedNodes(preferredNodeId);
  const attemptNode = async (node, timeoutMs) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const url = `${node.origin}${cleanPath}`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9,bn;q=0.8",
          Cookie: "mlbd_show18=1; hide18On=false",
          Referer: `${node.origin}/`
        }
      });
      if (res.status === 403 || res.status === 503) {
        throw new Error(`CF_BLOCK_${res.status}`);
      }
      if (!res.ok && res.status !== 404) {
        throw new Error(`HTTP ${res.status}`);
      }
      const html = await res.text();
      if (!html || html.length < 1200 || !html.includes("movie-card") && !html.includes("mlbdInlinePlayerData") && !html.includes('<div class="n">404</div>')) {
        throw new Error("CF_CHALLENGE_HTML");
      }
      const finalOrigin = new URL(res.url || url).origin;
      mlbdCloudflareBlockedUntil = 0;
      return { html, finalOrigin, activeNodeId: node.id };
    } finally {
      clearTimeout(timer);
    }
  };
  const mirrorKey = `${preferredNodeId || "auto"}::${cleanPath}`;
  const cachedMirror = mirrorHtmlCache.get(mirrorKey);
  if (cachedMirror && cachedMirror.expiresAt > Date.now()) {
    return cachedMirror.data;
  }
  const existingFlight = inFlightMirrorMap.get(mirrorKey);
  if (existingFlight) {
    return existingFlight;
  }
  const runMirrorFetch = (async () => {
    try {
      const winner = await Promise.any(
        orderedNodes.slice(0, 2).map((node) => attemptNode(node, 6500))
      );
      pruneCacheMap(mirrorHtmlCache, 12);
      mirrorHtmlCache.set(mirrorKey, { data: winner, expiresAt: Date.now() + 3e4 });
      return winner;
    } catch {
      for (const node of orderedNodes.slice(2)) {
        try {
          const fallbackWinner = await attemptNode(node, 6500);
          pruneCacheMap(mirrorHtmlCache, 12);
          mirrorHtmlCache.set(mirrorKey, { data: fallbackWinner, expiresAt: Date.now() + 3e4 });
          return fallbackWinner;
        } catch {
        }
      }
    }
    if (!customOrigin) {
      mlbdCloudflareBlockedUntil = Date.now() + 15e3;
    }
    throw new Error("All cinema stream nodes unreachable");
  })();
  inFlightMirrorMap.set(mirrorKey, runMirrorFetch);
  try {
    return await runMirrorFetch;
  } finally {
    inFlightMirrorMap.delete(mirrorKey);
  }
}
function parseMovieCards(html) {
  const bodyIdx = html.indexOf("<body");
  const body = bodyIdx >= 0 ? html.slice(bodyIdx) : html;
  const blocks = body.split(/<div class="movie-card"/i).slice(1);
  const items = [];
  const seenPaths = /* @__PURE__ */ new Set();
  for (const block of blocks) {
    const chunk = block.slice(0, 3200);
    if (chunk.includes("'+esc(") || chunk.includes("${")) continue;
    const titleMatch = chunk.match(/class=["']title["'][^>]*>([\s\S]*?)<\/a>/i) || chunk.match(/alt=["']([^"']+)["']/i);
    const hrefMatch = chunk.match(/<a[^>]+href=["']([^"']+)["']/i);
    if (!titleMatch || !hrefMatch) continue;
    const rawHref = hrefMatch[1].trim();
    if (!rawHref || rawHref.includes("'+") || rawHref === "#") continue;
    let itemPath = "";
    try {
      itemPath = rawHref.startsWith("http") ? new URL(rawHref).pathname : rawHref.startsWith("/") ? rawHref : `/${rawHref}`;
    } catch {
      continue;
    }
    if (seenPaths.has(itemPath)) continue;
    const title = decodeHtmlEntities(titleMatch[1]);
    if (!title) continue;
    const titleKey = getCanonicalTitleKey(title);
    if (titleKey && seenPaths.has(`title::${titleKey}`)) continue;
    const cardImgTag = (chunk.match(/<img\b[^>]*>/i) || [])[0] || "";
    const poster = extractRealImgSrc(cardImgTag);
    const posterKey = poster ? poster.toLowerCase().split("?")[0].trim() : "";
    if (posterKey && seenPaths.has(`poster::${posterKey}`)) continue;
    seenPaths.add(itemPath);
    if (titleKey) seenPaths.add(`title::${titleKey}`);
    if (posterKey) seenPaths.add(`poster::${posterKey}`);
    const quality = decodeHtmlEntities(
      (chunk.match(/<span class=["']quality["'][^>]*>([\s\S]*?)<\/span>/i) || [])[1] || "WEB-DL"
    );
    const language = decodeHtmlEntities(
      (chunk.match(/<span class=["']language["'][^>]*>([\s\S]*?)<\/span>/i) || [])[1] || "MULTI"
    );
    const views = decodeHtmlEntities(
      (chunk.match(/<span class=["']views-badge-top["'][^>]*>[\s\S]*?<\/i>\s*([^<]+)<\/span>/i) || [])[1] || "2.4K"
    );
    const rawTimeAgo = decodeHtmlEntities(
      (chunk.match(/<div class=["']upload-time["'][^>]*>([\s\S]*?)<\/div>/i) || [])[1] || "Recently added"
    );
    const rawEpisodePill = decodeHtmlEntities(
      (chunk.match(/<span class=["']badge ep-badge[^"']*["'][^>]*>([\s\S]*?)<\/span>/i) || [])[1] || ""
    );
    const cleanedTime = cleanTimeAgoAndEpisode(
      rawTimeAgo,
      rawEpisodePill,
      itemPath || title,
      items.length
    );
    const isPinned = chunk.includes("pin-badge") || chunk.includes('data-pin="1"');
    const isAdult = chunk.includes('data-18="1"') || itemPath.includes("18plus") || cleanedTime.episodePill.toUpperCase().includes("18+") || /\b(?:18\+|ullu|kooku|altbalaji|fliz|hotshots|uncut\s*18|erotic|softcore|xxx|porn|kamakatha|bhabhi\s*uncut|desix)\b/i.test(
      title
    );
    let typeBadge = "MOVIE";
    if (itemPath.includes("/anime/")) typeBadge = "ANIME";
    else if (itemPath.includes("/drama/")) typeBadge = "DRAMA";
    else if (itemPath.includes("/series/") || Boolean(cleanedTime.episodePill)) typeBadge = "SERIES";
    const r2TsMatch = poster.match(/poster_[a-z0-9_]*?(17\d{8})\./i);
    const r2EpochMs = r2TsMatch ? parseInt(r2TsMatch[1], 10) * 1e3 : 0;
    const nowMs = Date.now();
    let pathHash = 2166136261 >>> 0;
    for (let c = 0; c < itemPath.length; c++) {
      pathHash ^= itemPath.charCodeAt(c);
      pathHash = Math.imul(pathHash, 16777619) >>> 0;
    }
    const minuteJitter = cleanedTime.minutesAgo >= 60 ? pathHash % 47 : 0;
    const computedUploadMs = r2EpochMs > nowMs - 48 * 36e5 && r2EpochMs <= nowMs ? r2EpochMs : nowMs - (cleanedTime.minutesAgo + minuteJitter) * 6e4;
    items.push({
      id: itemPath.replace(/[^a-zA-Z0-9_-]/g, "_"),
      title,
      // Never expose upstream URL; keep clean relative path
      url: itemPath,
      path: itemPath,
      poster,
      quality: quality || "HD",
      views: views || "1.9K",
      language: language || "MULTI",
      typeBadge,
      timeAgo: cleanedTime.timeAgo,
      episodePill: cleanedTime.episodePill,
      isPinned,
      isAdult,
      uploadedAtMs: computedUploadMs
    });
  }
  const pageMatches = [...body.matchAll(/\/page\/(\d+)/g)].map((m) => Number(m[1])).filter((n) => !isNaN(n) && n > 0 && n <= 2e3);
  const maxPage = pageMatches.length > 0 ? Math.max(...pageMatches) : 520;
  return { items, maxPage };
}
function isPlaceholderPosterUrl(url) {
  if (!url) return true;
  const low = url.trim().toLowerCase();
  return !low.startsWith("http://") && !low.startsWith("https://") || low.includes("mlbd_load.svg") || low.includes("/images/load") || low.includes("placeholder.svg") || low.endsWith("/loading.svg") || low.endsWith("/loading.gif");
}
function extractRealImgSrc(imgTagHtml) {
  if (!imgTagHtml) return "";
  const withoutHandlers = imgTagHtml.replace(/\bon[a-z]+\s*=\s*(?:"[^"]*"|'[^']*')/gi, "");
  const candidates = [];
  const dataSrc = withoutHandlers.match(/\bdata-(?:lazy-)?src\s*=\s*["'](https?:\/\/[^"']+)["']/i);
  if (dataSrc?.[1]) candidates.push(dataSrc[1].trim());
  const dataOrig = withoutHandlers.match(/\bdata-original\s*=\s*["'](https?:\/\/[^"']+)["']/i);
  if (dataOrig?.[1]) candidates.push(dataOrig[1].trim());
  const plainSrc = withoutHandlers.match(/(?<![.\w-])src\s*=\s*["'](https?:\/\/[^"']+)["']/i);
  if (plainSrc?.[1]) candidates.push(plainSrc[1].trim());
  for (const url of candidates) {
    if (!isPlaceholderPosterUrl(url)) return url;
  }
  return "";
}
var mlbdFslResolveCache = /* @__PURE__ */ new Map();
function isAllowedMlbdFileUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    let activeHost = "";
    try {
      activeHost = new URL(activeMovieLinkBdOrigin).hostname.toLowerCase();
    } catch {
      activeHost = "";
    }
    const isMlbdHost = activeHost && host === activeHost || /(?:^|\.)movielinkbd\.[a-z]{2,}$/i.test(host);
    return isMlbdHost && u.pathname.startsWith("/file/");
  } catch {
    return false;
  }
}
function isSafeResolvedVideoHostUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h === "127.0.0.1" || h === "::1" || h.startsWith("10.") || h.startsWith("192.168.") || h.startsWith("169.254.") || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
var inFlightMlbdFslResolves = /* @__PURE__ */ new Map();
async function resolveMovieLinkBdFslDirectUrl(fileUrl, refererPath = "/") {
  if (!fileUrl || !isAllowedMlbdFileUrl(fileUrl)) return null;
  const cacheHit = mlbdFslResolveCache.get(fileUrl);
  if (cacheHit && cacheHit.expiresAt > Date.now()) {
    return cacheHit.data;
  }
  const existingInFlight = inFlightMlbdFslResolves.get(fileUrl);
  if (existingInFlight) {
    return existingInFlight;
  }
  const task = (async () => {
    const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
    try {
      const parsedFile = new URL(fileUrl);
      const origin = parsedFile.origin;
      const cleanRef = refererPath.startsWith("http") ? refererPath : `${origin}${refererPath.startsWith("/") ? refererPath : `/${refererPath}`}`;
      const step1Res = await fetch(fileUrl, {
        redirect: "follow",
        signal: AbortSignal.timeout(4500),
        headers: {
          "User-Agent": ua,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          Referer: cleanRef
        }
      });
      if (!step1Res.ok) {
        pruneCacheMap(mlbdFslResolveCache, 300);
        mlbdFslResolveCache.set(fileUrl, { data: null, expiresAt: Date.now() + 2 * 6e4 });
        return null;
      }
      const getSetCookie1 = step1Res.headers.getSetCookie;
      const cookies = typeof getSetCookie1 === "function" ? getSetCookie1.call(step1Res.headers).map((c) => c.split(";")[0]) : [];
      const html1 = await step1Res.text();
      const extractDirectFromHtml = (html) => {
        const fslDirect = html.match(/https:\/\/(?:fsl\.movielink\.tv|fsldownload\.com)\/d\/[^"'\s<>]+/i);
        if (fslDirect?.[0] && isSafeResolvedVideoHostUrl(fslDirect[0])) return fslDirect[0];
        const directMedia = html.match(
          /https:\/\/[^"'\s<>]+(?:\.mp4|\.mkv|\.m3u8)(?:\?[^"'\s<>]*)?/i
        );
        if (directMedia?.[0] && isSafeResolvedVideoHostUrl(directMedia[0])) return directMedia[0];
        return "";
      };
      let directUrl = extractDirectFromHtml(html1);
      if (!directUrl) {
        const fslAnchor = html1.match(
          /<a[^>]*data-host=["']fsl["'][^>]*href=["']([^"']+)["']|<a[^>]*href=["']([^"']+)["'][^>]*data-host=["']fsl["']/i
        );
        const fslHref = (fslAnchor?.[1] || fslAnchor?.[2] || "").trim();
        if (fslHref) {
          const fslHopUrl = fslHref.startsWith("http") ? fslHref : `${origin}${fslHref.startsWith("/") ? fslHref : `/${fslHref}`}`;
          if (isAllowedMlbdFileUrl(fslHopUrl)) {
            const step2Res = await fetch(fslHopUrl, {
              redirect: "follow",
              signal: AbortSignal.timeout(4500),
              headers: {
                "User-Agent": ua,
                Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                Referer: fileUrl,
                ...cookies.length > 0 ? { Cookie: cookies.join("; ") } : {}
              }
            });
            if (step2Res.ok) {
              const html2 = await step2Res.text();
              directUrl = extractDirectFromHtml(html2);
            }
          }
        }
      }
      if (!directUrl || !isSafeResolvedVideoHostUrl(directUrl)) {
        pruneCacheMap(mlbdFslResolveCache, 300);
        mlbdFslResolveCache.set(fileUrl, { data: null, expiresAt: Date.now() + 2 * 6e4 });
        return null;
      }
      let contentType = "video/mp4";
      let filename = "";
      let isArchive = false;
      try {
        const probe = await fetch(directUrl, {
          redirect: "follow",
          signal: AbortSignal.timeout(2800),
          headers: {
            "User-Agent": ua,
            Range: "bytes=0-15",
            Referer: `${origin}/`
          }
        });
        contentType = String(probe.headers.get("content-type") || "").toLowerCase();
        const cd = String(probe.headers.get("content-disposition") || "");
        const fnMatch = cd.match(/filename\*=UTF-8''([^;\r\n]+)|filename="?([^";\r\n]+)"?/i);
        filename = decodeURIComponent(fnMatch?.[1] || fnMatch?.[2] || "").trim();
        try {
          await probe.body?.cancel();
        } catch {
        }
        if (!probe.ok && probe.status !== 206) {
          pruneCacheMap(mlbdFslResolveCache, 300);
          mlbdFslResolveCache.set(fileUrl, { data: null, expiresAt: Date.now() + 2 * 6e4 });
          return null;
        }
        if (/text\/html|application\/xhtml/i.test(contentType)) {
          pruneCacheMap(mlbdFslResolveCache, 300);
          mlbdFslResolveCache.set(fileUrl, { data: null, expiresAt: Date.now() + 2 * 6e4 });
          return null;
        }
        isArchive = /application\/(?:zip|x-rar|x-7z|gzip|x-tar)/i.test(contentType) || /\.(?:zip|rar|7z|tar|gz)$/i.test(filename);
      } catch {
      }
      const resolved = {
        directUrl,
        contentType: contentType || "video/mp4",
        filename,
        isArchive,
        resolvedAt: Date.now()
      };
      pruneCacheMap(mlbdFslResolveCache, 60);
      mlbdFslResolveCache.set(fileUrl, { data: resolved, expiresAt: Date.now() + 15 * 6e4 });
      return resolved;
    } catch {
      return null;
    }
  })();
  inFlightMlbdFslResolves.set(fileUrl, task);
  try {
    return await task;
  } finally {
    inFlightMlbdFslResolves.delete(fileUrl);
  }
}
async function resolveMovieLinkBdEpisodeDirectSources(sources, refererPath) {
  if (!Array.isArray(sources) || sources.length === 0) return [];
  const candidates = sources.slice(0, 4);
  const resolvedList = await Promise.all(
    candidates.map(async (src) => {
      let rawCandidate = src.url || "";
      if (rawCandidate.startsWith("/api/mb-stream")) {
        try {
          const parsed = new URL(rawCandidate, "http://localhost");
          const tok = parsed.searchParams.get("t") || "";
          if (tok) rawCandidate = decodeGatewayToken(tok) || rawCandidate;
        } catch {
        }
      }
      if (isAllowedMlbdFileUrl(rawCandidate)) {
        const fsl = await resolveMovieLinkBdFslDirectUrl(rawCandidate, refererPath);
        if (!fsl || fsl.isArchive || !fsl.directUrl) return null;
        const isHls = /\.m3u8(\?|$)/i.test(fsl.directUrl) || fsl.contentType.includes("mpegurl");
        const isMkv = fsl.contentType.includes("matroska") || /\.mkv$/i.test(fsl.filename);
        return {
          ...src,
          url: fsl.directUrl,
          downloadUrl: fsl.directUrl,
          type: isHls ? "hls" : isMkv ? "mkv" : "mp4",
          name: sanitizeBrandText(fsl.filename || src.name || "CinePulse Direct HD")
        };
      }
      if (/^https?:\/\//i.test(rawCandidate) && !rawCandidate.includes("/file/") && !/\.(?:zip|rar|7z)(\?|$)/i.test(rawCandidate)) {
        return { ...src, url: rawCandidate };
      }
      return null;
    })
  );
  return resolvedList.filter((s) => s !== null);
}
function parseMovieDetail(html, itemPath, origin) {
  let inlineData = null;
  const playerScriptMatch = html.match(
    /<script[^>]*id=["']mlbdInlinePlayerData["'][^>]*data-s=["']([^"']+)["'][^>]*data-r=["'](\d+)["'][^>]*>([\s\S]*?)<\/script>/i
  );
  if (playerScriptMatch) {
    const decodedJson = decodeMlbdCipher(
      playerScriptMatch[3],
      playerScriptMatch[1],
      parseInt(playerScriptMatch[2], 10) || 600
    );
    try {
      inlineData = JSON.parse(decodedJson);
    } catch {
      inlineData = null;
    }
  }
  const downloadButtons = [];
  const topDownloadButtonsRaw = [];
  const dlRegex = /<a\b([^>]*data-dl=["'][^"']+["'][^>]*)>([\s\S]*?)<\/a>/gi;
  const epSectionStart = html.search(/<section[^>]*id=["']mlbdEpisodeDownloads["']/i);
  for (const match of html.matchAll(dlRegex)) {
    const attrs = match[1] || "";
    const dlVal = (attrs.match(/\bdata-dl=["']([^"']+)["']/i) || [])[1] || "";
    const dsVal = (attrs.match(/\bdata-ds=["']([^"']+)["']/i) || [])[1] || "";
    const drVal = (attrs.match(/\bdata-dr=["'](\d+)["']/i) || [])[1] || "300";
    const sigVal = (attrs.match(/\bdata-mlbd-download-sig=["']([^"']+)["']/i) || [])[1] || "";
    if (!dlVal || !dsVal) continue;
    const decodedHref = decodeMlbdCipher(dlVal, dsVal, parseInt(drVal, 10) || 300);
    const label = decodeHtmlEntities(match[2]);
    if (decodedHref) {
      const fullDlUrl = decodedHref.startsWith("http") ? decodedHref : `${origin}${decodedHref.startsWith("/") ? "" : "/"}${decodedHref}`;
      const bracketMatch = label.match(/\[(.*?)\]/);
      const parts = bracketMatch ? bracketMatch[1].split("\u2022").map((s) => s.trim()) : [];
      const btnObj = {
        label: sanitizeBrandText(label || "High-Speed Direct Download"),
        url: fullDlUrl,
        quality: parts[0] || "HD",
        size: parts[1] || ""
      };
      downloadButtons.push(btnObj);
      if (epSectionStart < 0 || (match.index ?? 0) < epSectionStart) {
        topDownloadButtonsRaw.push({ ...btnObj, sig: sigVal });
      }
    }
  }
  const rawTitle = inlineData?.title || decodeHtmlEntities((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "Cinema Title");
  const title = sanitizeBrandText(rawTitle);
  const posterContainerMatch = html.match(
    /<div class=["']image-container-view["'][^>]*>[\s\S]{0,1200}?(<img\b[^>]*>)/i
  );
  const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["'](https?:\/\/[^"']+)["']/i) || html.match(/<meta[^>]*content=["'](https?:\/\/[^"']+)["'][^>]*property=["']og:image["']/i);
  const inlinePoster = typeof inlineData?.poster === "string" && !isPlaceholderPosterUrl(inlineData.poster) ? inlineData.poster : "";
  const containerPoster = posterContainerMatch?.[1] ? extractRealImgSrc(posterContainerMatch[1]) : "";
  const ogPoster = ogImageMatch?.[1] && !isPlaceholderPosterUrl(ogImageMatch[1]) ? ogImageMatch[1].trim() : "";
  const poster = inlinePoster || containerPoster || ogPoster || "";
  const qualityNote = sanitizeBrandText(
    decodeHtmlEntities(
      (html.match(/<div class=["']movie-info-view["'][\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || ""
    )
  );
  const extractInfoLine = (keyword) => {
    const regex = new RegExp(`<p class=["']info-line["'][^>]*>[\\s\\S]*?${keyword}:?<\\/b>([\\s\\S]*?)<\\/p>`, "i");
    const m = html.match(regex);
    return m ? decodeHtmlEntities(m[1]) : "";
  };
  const genre = extractInfoLine("Genre") || "Cinema, Entertainment";
  const language = extractInfoLine("Language") || "Multi Audio";
  const quality = extractInfoLine("Quality") || "WEB-DL";
  const resolution = extractInfoLine("Resolution") || "1080p | 720p | 480p";
  const releaseDate = extractInfoLine("Released") || "2026";
  const storyline = sanitizeBrandText(
    decodeHtmlEntities(
      (html.match(/<p class=["']story-text["'][^>]*>([\s\S]*?)<\/p>/i) || [])[1] || (html.match(/<meta name=["']description["'] content=["']([^"']+)["']/i) || [])[1] || ""
    )
  );
  const trailerMatch = html.match(/data-mlbd-trailer=["']([a-zA-Z0-9_-]{6,20})["']/i);
  const youtubeTrailerId = trailerMatch ? trailerMatch[1] : "";
  const cast = [];
  const castRegex = /<a class=["']mlbd-cast__p["'][^>]+href=["']([^"']+)["'][^>]*>[\s\S]*?(<img\b[^>]*>)[\s\S]*?<b>([\s\S]*?)<\/b>[\s\S]*?<small>([\s\S]*?)<\/small>/gi;
  for (const m of html.matchAll(castRegex)) {
    const actorName = decodeHtmlEntities(m[3]);
    if (actorName) {
      cast.push({
        url: `/search?q=${encodeURIComponent(actorName)}`,
        photo: extractRealImgSrc(m[2]),
        name: actorName,
        role: decodeHtmlEntities(m[4])
      });
    }
  }
  let communityScore;
  const voteMatch = html.match(/data-summary=["']([^"']+)["']/i);
  if (voteMatch) {
    try {
      const parsedVote = JSON.parse(decodeHtmlEntities(voteMatch[1]));
      communityScore = {
        recommendedPercent: Number(parsedVote.recommended_percent) || 88,
        totalVotes: Number(parsedVote.total) || 24,
        verdict: sanitizeBrandText(parsedVote.verdict || "\u09A6\u09B0\u09CD\u09B6\u0995\u09A6\u09C7\u09B0 \u09AA\u099B\u09A8\u09CD\u09A6")
      };
    } catch {
    }
  }
  const inferStreamQuality = (s) => {
    const combined = `${s?.quality_label || ""} ${s?.name || ""}`.toLowerCase();
    if (/\b(2160p|4k)\b/.test(combined)) return 2160;
    if (/\b(1080p|full\s*hd)\b/.test(combined)) return 1080;
    if (/\b(480p|360p)\b/.test(combined)) return 480;
    if (/\b720p\b/.test(combined)) return 720;
    const q = Number(s?.quality);
    if (q === 480 || q === 720 || q === 1080 || q === 2160) return q;
    if (/best\s*quality/i.test(combined)) return 1080;
    return 720;
  };
  const scoreSourceForSmoothPlay = (src) => {
    const isHevc = /\b(hevc|h\.?265|x265|10bit)\b/i.test(`${src.name} ${src.qualityLabel}`);
    const isBestHeavy = /best\s*quality/i.test(src.qualityLabel || "");
    let score = isHevc ? 200 : 1e3;
    if (isBestHeavy) score -= 250;
    if (/\.(mp4|m4v|m3u8)(\?|$)/i.test(src.url)) score += 90;
    if (/r2\.dev|workers\.dev|cloudflare|fsldownload|pixeldrain/i.test(src.url)) score += 50;
    if (src.quality >= 360 && src.quality <= 576) score += 650;
    else if (src.quality === 720) score += 500;
    else if (src.quality === 1080) score += 350;
    else if (src.quality === 2160) score += 150;
    else score += 200;
    return score;
  };
  const mapRawEpisode = (ep, idx) => {
    const rawSources = Array.isArray(ep.sources) ? ep.sources.filter((s) => s && (s.url || s.download_url)).map((s, sIdx) => {
      const rawUrl = String(s.url || "");
      const rawStreamUrl = rawUrl.startsWith("http") ? rawUrl : rawUrl ? `${origin}${rawUrl.startsWith("/") ? "" : "/"}${rawUrl}` : "";
      const rawDlUrl = String(s.download_url || s.url || "");
      const fullDlUrl = rawDlUrl.startsWith("http") ? rawDlUrl : rawDlUrl ? `${origin}${rawDlUrl.startsWith("/") ? "" : "/"}${rawDlUrl}` : "";
      const realQuality = inferStreamQuality(s);
      const cleanStreamName = sanitizeBrandText(String(s.name || `${title} - ${realQuality}p`));
      const fileSlug = (cleanStreamName || "CinePulse-HD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
      const isDirectFile = rawStreamUrl.startsWith("http") && !/\/embed\/|abyssplayer|abysscdn|vidsrc|multiembed|autoembed/i.test(rawStreamUrl);
      const proxiedStreamUrl = isDirectFile ? `/api/mb-stream.mp4?t=${encodeGatewayToken(rawStreamUrl)}&name=${encodeURIComponent(fileSlug)}` : rawStreamUrl;
      const isDirectDl = fullDlUrl.startsWith("http") && (/\.(mp4|mkv|m4v)(\?|$)/i.test(fullDlUrl) || /workers\.dev|r2\.dev|fsldownload|cloudflare/i.test(fullDlUrl));
      const proxiedDlUrl = isDirectDl ? `/api/mb-stream.mp4?t=${encodeGatewayToken(fullDlUrl)}&dl=1&name=${encodeURIComponent(fileSlug)}` : encodeGatewayUrl(fullDlUrl);
      const rawExt = String(s.type || "").toLowerCase();
      const inferredType = rawExt === "mp4" || /\.mp4(\?|$)/i.test(rawStreamUrl) ? "mp4" : rawExt || (/\.mkv(\?|$)/i.test(rawStreamUrl) ? "mkv" : "mp4");
      return {
        id: String(s.id || `src-${idx}-${realQuality}-${sIdx}`),
        quality: realQuality,
        qualityLabel: s.quality_label || `${realQuality}p`,
        audio: sanitizeBrandText(String(s.audio || "Multi Audio")),
        audioLanguages: Array.isArray(s.audio_languages) ? s.audio_languages.map((a) => sanitizeBrandText(String(a))) : [sanitizeBrandText(String(s.audio || "Original"))],
        provider: `CinePulse Cloud #${sIdx + 1}`,
        url: proxiedStreamUrl,
        downloadUrl: proxiedDlUrl,
        type: inferredType,
        name: cleanStreamName,
        screenshot: s.screenshot || void 0
      };
    }) : [];
    const sources = [...rawSources].sort(
      (a, b) => scoreSourceForSmoothPlay(b) - scoreSourceForSmoothPlay(a)
    );
    const rawLabel = sanitizeBrandText(
      String(ep.label || (ep.number ? `Episode ${ep.number}` : "Full Movie"))
    );
    const rangeMatch = rawLabel.match(/(?:ep(?:isode)?|e)\s*0*(\d{1,4})\s*[-–—]\s*0*(\d{1,4})/i);
    const singleEpMatch = rawLabel.match(/s\d+\s*e0*(\d{1,4})/i) || rawLabel.match(/(?:ep(?:isode)?|e)\s*0*(\d{1,4})/i);
    const seasonMatch = rawLabel.match(/\bs(?:eason)?\s*0*(\d{1,2})\b/i);
    const parsedStart = rangeMatch ? Number(rangeMatch[1]) : singleEpMatch ? Number(singleEpMatch[1]) : null;
    const parsedEnd = rangeMatch ? Number(rangeMatch[2]) : parsedStart;
    const number = ep.number !== null && ep.number !== void 0 ? Number(ep.number) : ep.range_start !== null && ep.range_start !== void 0 ? Number(ep.range_start) : parsedStart;
    const rangeStart = ep.range_start !== null && ep.range_start !== void 0 ? Number(ep.range_start) : number;
    const rangeEnd = ep.range_end !== null && ep.range_end !== void 0 ? Number(ep.range_end) : parsedEnd ?? rangeStart;
    const season = ep.season !== null && ep.season !== void 0 ? Number(ep.season) : seasonMatch ? Number(seasonMatch[1]) : null;
    return {
      id: String(ep.id || `ep-${idx + 1}`),
      label: rawLabel,
      number,
      rangeStart,
      rangeEnd,
      season,
      kind: String(ep.kind || (number !== null ? "episode" : "movie")),
      sources
    };
  };
  let episodes = Array.isArray(inlineData?.episodes) ? inlineData.episodes.map((ep, idx) => mapRawEpisode(ep, idx)).filter((ep) => ep.sources.length > 0).sort((a, b) => {
    const sA = a.season ?? 0;
    const sB = b.season ?? 0;
    if (sA !== sB && a.season !== null && b.season !== null) return sA - sB;
    const nA = a.rangeStart ?? a.number ?? 999999;
    const nB = b.rangeStart ?? b.number ?? 999999;
    if (nA !== nB) return nA - nB;
    return (a.rangeEnd ?? nA) - (b.rangeEnd ?? nB);
  }) : [];
  if (episodes.length === 0) {
    const isArchiveButton = (labelStr, sigStr) => /\.(?:zip|rar|7z)\b|\b(?:zip\s*pack|complete\.?zip|full\s*zip)\b/i.test(`${labelStr} ${sigStr}`);
    const buildMlbdFallbackSource = (btn, idPrefix, sIdx) => {
      const qNum = inferStreamQuality({ quality_label: btn.quality, name: btn.label });
      const cleanName = sanitizeBrandText(`${title} - ${btn.quality || `${qNum}p`}${btn.size ? ` (${btn.size})` : ""}`);
      const slug = cleanName.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "CinePulse-HD";
      const proxied = `/api/mb-stream.mp4?t=${encodeGatewayToken(btn.url)}&ref=${encodeURIComponent(itemPath)}&name=${encodeURIComponent(slug)}`;
      const isMkv = /\.mkv\b/i.test(btn.sig);
      return {
        id: `${idPrefix}-${qNum}-${sIdx}`,
        quality: qNum,
        qualityLabel: btn.quality || `${qNum}p`,
        audio: language || "Multi Audio",
        audioLanguages: [language || "Original"],
        provider: `CinePulse Cloud #${sIdx + 1}`,
        url: proxied,
        downloadUrl: `${proxied}&dl=1`,
        type: isMkv ? "mkv" : "mp4",
        name: cleanName
      };
    };
    if (epSectionStart >= 0) {
      const epSectionEndIdx = html.indexOf("</section>", epSectionStart);
      const epSectionHtml = epSectionEndIdx > epSectionStart ? html.slice(epSectionStart, epSectionEndIdx) : html.slice(epSectionStart);
      const cardParts = epSectionHtml.split(/<div\s+[^>]*class=["'][^"']*\bep-card\b[^"']*["']/i).slice(1);
      const parsedEpCards = [];
      for (let idx = 0; idx < cardParts.length; idx++) {
        const block = cardParts[idx].slice(0, 12e3);
        const tagEnd = block.indexOf(">");
        const cardAttrs = tagEnd >= 0 ? block.slice(0, tagEnd) : "";
        const cardBody = tagEnd >= 0 ? block.slice(tagEnd + 1) : block;
        const seasonAttr = (cardAttrs.match(/data-season-number=["'](\d+)["']/i) || [])[1];
        const epNumAttr = (cardAttrs.match(/data-episode-number=["'](\d+)["']/i) || [])[1];
        const rangeStartAttr = (cardAttrs.match(/data-range-start=["'](\d+)["']/i) || [])[1];
        const rangeEndAttr = (cardAttrs.match(/data-range-end=["'](\d+)["']/i) || [])[1];
        const epIdAttr = (cardAttrs.match(/data-player-episode-id=["']([^"']+)["']/i) || [])[1];
        const cardTitle = decodeHtmlEntities(
          (cardBody.match(/<h5[^>]*class=["'][^"']*mlbd-episode-title[^"']*["'][^>]*>([\s\S]*?)<\/h5>/i) || [])[1] || (epNumAttr ? `Episode ${epNumAttr}` : `Episode ${idx + 1}`)
        );
        const epSources = [];
        let sIdx = 0;
        for (const m of cardBody.matchAll(dlRegex)) {
          const attrs = m[1] || "";
          const dlVal = (attrs.match(/\bdata-dl=["']([^"']+)["']/i) || [])[1] || "";
          const dsVal = (attrs.match(/\bdata-ds=["']([^"']+)["']/i) || [])[1] || "";
          const drVal = (attrs.match(/\bdata-dr=["'](\d+)["']/i) || [])[1] || "300";
          const sigVal = (attrs.match(/\bdata-mlbd-download-sig=["']([^"']+)["']/i) || [])[1] || "";
          if (!dlVal || !dsVal) continue;
          const decodedHref = decodeMlbdCipher(dlVal, dsVal, parseInt(drVal, 10) || 300);
          const btnLabel = decodeHtmlEntities(m[2]);
          if (!decodedHref || isArchiveButton(btnLabel, sigVal)) continue;
          const fullUrl = decodedHref.startsWith("http") ? decodedHref : `${origin}${decodedHref.startsWith("/") ? "" : "/"}${decodedHref}`;
          const bracketMatch = btnLabel.match(/\[(.*?)\]/);
          const parts = bracketMatch ? bracketMatch[1].split("\u2022").map((s) => s.trim()) : [];
          epSources.push(
            buildMlbdFallbackSource(
              {
                label: btnLabel,
                url: fullUrl,
                quality: parts[0] || "HD",
                size: parts[1] || "",
                sig: sigVal
              },
              `mlbd-ep-${idx + 1}`,
              sIdx++
            )
          );
        }
        if (epSources.length > 0) {
          const epNum = epNumAttr ? parseInt(epNumAttr, 10) : idx + 1;
          parsedEpCards.push({
            id: epIdAttr || `ep-${idx + 1}`,
            label: cardTitle,
            number: epNum,
            rangeStart: rangeStartAttr ? parseInt(rangeStartAttr, 10) : epNum,
            rangeEnd: rangeEndAttr ? parseInt(rangeEndAttr, 10) : epNum,
            season: seasonAttr ? parseInt(seasonAttr, 10) : 1,
            kind: "episode",
            sources: [...epSources].sort((a, b) => scoreSourceForSmoothPlay(b) - scoreSourceForSmoothPlay(a))
          });
        }
      }
      if (parsedEpCards.length > 0) {
        episodes = parsedEpCards.sort((a, b) => {
          const sA = a.season ?? 0;
          const sB = b.season ?? 0;
          if (sA !== sB) return sA - sB;
          return (a.rangeStart ?? a.number ?? 999999) - (b.rangeStart ?? b.number ?? 999999);
        });
      }
    }
    if (episodes.length === 0 && topDownloadButtonsRaw.length > 0) {
      const isSeriesPath = itemPath.includes("/series/") || /\bS\d+\b/i.test(title);
      const playableButtons = topDownloadButtonsRaw.filter((b) => {
        if (isArchiveButton(b.label, b.sig)) return false;
        return true;
      });
      if (playableButtons.length > 0) {
        const movieSources = playableButtons.map(
          (b, sIdx) => buildMlbdFallbackSource(b, "mlbd-main", sIdx)
        );
        episodes = [
          {
            id: isSeriesPath ? "ep-1" : "movie-main",
            label: isSeriesPath ? "Episode 1 / Full Stream" : "Full Movie",
            number: isSeriesPath ? 1 : null,
            rangeStart: isSeriesPath ? 1 : null,
            rangeEnd: isSeriesPath ? 1 : null,
            season: isSeriesPath ? 1 : null,
            kind: isSeriesPath ? "episode" : "movie",
            sources: [...movieSources].sort((a, b) => scoreSourceForSmoothPlay(b) - scoreSourceForSmoothPlay(a))
          }
        ];
      }
    }
  }
  let screenshots = Array.isArray(inlineData?.screenshots) ? inlineData.screenshots.map((s) => String(s?.url || "").trim()).filter((u) => Boolean(u) && !isPlaceholderPosterUrl(u)) : [];
  if (screenshots.length === 0) {
    const ssTags = html.match(/<img\b[^>]*class=["'][^"']*screenshot-img[^"']*["'][^>]*>/gi) || [];
    screenshots = ssTags.map((tag) => extractRealImgSrc(tag)).filter((u) => Boolean(u) && !isPlaceholderPosterUrl(u));
  }
  return {
    title,
    url: itemPath,
    poster,
    qualityNote,
    typeBadge: inlineData?.content_type === "series" || itemPath.includes("/series/") || episodes.length > 1 ? "SERIES" : "MOVIE",
    language,
    quality,
    genre,
    resolution,
    releaseDate,
    storyline,
    youtubeTrailerId,
    screenshots,
    episodes,
    downloadButtons,
    cast: cast.slice(0, 12),
    communityScore
  };
}
function extractBaseSeriesTitle(rawTitle) {
  return String(rawTitle || "").replace(/\[.*?\]|\(.*?\)/g, " ").replace(/\b(?:S\d+|Season\s*\d+(?:-\d+)?|Ep(?:isode)?\s*\d+(?:-\d+)?|Complete(?:d)?|Added|Full\s*HD|ORG|Hindi|Bangla|Bengali|Dual|Multi|Audio|Watch|Online|Download|WEB-DL|HDTC|4K|The\s*Movie)\b/gi, " ").replace(/[:\-–—|]+/g, " ").replace(/\s{2,}/g, " ").trim();
}
function sanitizeMlbdSlugSegment(raw) {
  return String(raw || "").trim().replace(/[^a-zA-Z0-9_+.-]/g, "").slice(0, 80);
}
function mapCategoryToMovieLinkBdPath(rawPath, page = 1, search = "") {
  if (search) {
    return page > 1 ? `/search?q=${encodeURIComponent(search)}&page=${page}` : `/search?q=${encodeURIComponent(search)}`;
  }
  const trimmed = (rawPath || "/").trim().replace(/\/page\/\d+\/?$/i, "").replace(/\/+$/, "") || "/";
  const p = trimmed.toLowerCase();
  let mlPath = "/";
  if (p === "/" || p === "/home" || p === "/hot-dhamaka" || p === "/new-uploads" || p === "/new-releases") {
    mlPath = "/";
  } else if (p === "/mostwatch/7d" || p === "/mostwatch" || p === "/trending") {
    mlPath = "/mostwatch/7d";
  } else if (p === "/adult18plus" || p === "/category/18plus" || p === "/18plus" || p.includes("adult18")) {
    mlPath = "/adult18plus";
  } else if (p === "/bollywood") {
    mlPath = "/bollywood";
  } else if (p === "/southindian" || p === "/south-indian" || p === "/south") {
    mlPath = "/southIndian";
  } else if (p === "/ongoing") {
    mlPath = "/ongoing";
  } else if (p === "/anime") {
    mlPath = "/anime";
  } else if (p === "/drama" || p === "/k-drama" || p === "/kdrama") {
    mlPath = "/drama";
  } else if (p === "/type/movies" || p === "/movies" || p === "/movie" || p === "/web/movie") {
    mlPath = "/type/movies";
  } else if (p === "/type/series" || p === "/series" || p === "/tv-series" || p === "/web/tv-series") {
    mlPath = "/type/series";
  } else if (p === "/wwe" || p === "/category/wwe") {
    mlPath = "/category/wwe";
  } else if (p.startsWith("/ott/")) {
    const slug = sanitizeMlbdSlugSegment(p.slice("/ott/".length).split("/")[0]);
    mlPath = slug ? `/ott/${slug}` : "/ott";
  } else if (p === "/ott") {
    mlPath = "/ott";
  } else if (p.startsWith("/collection/")) {
    const slug = sanitizeMlbdSlugSegment(p.slice("/collection/".length).split("/")[0]);
    mlPath = slug ? `/collection/${slug}` : "/collections";
  } else if (p === "/collections") {
    mlPath = "/collections";
  } else if (p.startsWith("/language/")) {
    const slug = sanitizeMlbdSlugSegment(p.slice("/language/".length).split("/")[0]);
    mlPath = slug ? `/language/${slug}` : "/";
  } else if (p.startsWith("/genre/")) {
    const slug = sanitizeMlbdSlugSegment(p.slice("/genre/".length).split("/")[0]);
    mlPath = slug ? `/genre/${slug}` : "/";
  } else if (p.startsWith("/category/")) {
    const slug = sanitizeMlbdSlugSegment(p.slice("/category/".length).split("/")[0]);
    mlPath = slug ? `/category/${slug}` : "/";
  } else if (p.includes("bangla-dubbed") || p.includes("bangladubbed")) {
    mlPath = "/language/bangla-dubbed";
  } else if (p.includes("bangla") || p.includes("bengali") || p.includes("kolkata")) {
    mlPath = "/language/bangla";
  } else if (p.includes("hindi-dubbed") || p.includes("hindidubbed")) {
    mlPath = "/language/hindi-dubbed";
  } else if (p.includes("dual-audio") || p.includes("dualaudio")) {
    mlPath = "/language/dual-audio";
  } else if (p.includes("hindi")) {
    mlPath = "/language/hindi";
  } else if (p.includes("tamil")) {
    mlPath = "/language/tamil";
  } else if (p.includes("telugu")) {
    mlPath = "/language/telugu";
  } else if (p.includes("malayalam")) {
    mlPath = "/language/malayalam";
  } else if (p.includes("kannada")) {
    mlPath = "/language/kannada";
  } else if (p.includes("hollywood") || p.includes("english")) {
    mlPath = "/language/english";
  } else if (p.includes("korean")) {
    mlPath = "/language/korean";
  } else if (p.includes("japanese")) {
    mlPath = "/language/japanese";
  } else if (p.includes("chinese")) {
    mlPath = "/language/chinese";
  } else if (p.includes("indonesian")) {
    mlPath = "/language/indonesian";
  } else if (p.includes("turkish")) {
    mlPath = "/language/turkish";
  } else if (p.includes("animation") || p.includes("family")) {
    mlPath = "/genre/animation";
  } else {
    const slug = p.split("/").filter(Boolean).pop() || "";
    return slug ? `/search?q=${encodeURIComponent(slug.replace(/-/g, " "))}` : "/";
  }
  if (page > 1 && !mlPath.includes("?")) {
    return `${mlPath === "/" ? "" : mlPath}/page/${page}`;
  }
  return mlPath;
}
async function fetchMovieLinkBdCatalog(rawPath, page = 1, search = "") {
  const mlPath = mapCategoryToMovieLinkBdPath(rawPath, page, search);
  try {
    const { html, finalOrigin } = await fetchFromMirrors(mlPath, "node-mlbd");
    if (finalOrigin && /movielinkbd\.[a-z]{2,}/i.test(finalOrigin)) {
      activeMovieLinkBdOrigin = finalOrigin;
      SERVER_NODES[1].origin = finalOrigin;
    }
    const parsed = parseMovieCards(html);
    if (parsed.items.length > 0) {
      return parsed;
    }
  } catch {
    try {
      await discoverActiveMovieLinkBdOrigin(true);
      mlbdCloudflareBlockedUntil = 0;
      const { html, finalOrigin } = await fetchFromMirrors(mlPath, "node-mlbd");
      if (finalOrigin && /movielinkbd\.[a-z]{2,}/i.test(finalOrigin)) {
        activeMovieLinkBdOrigin = finalOrigin;
        SERVER_NODES[1].origin = finalOrigin;
      }
      const parsed = parseMovieCards(html);
      if (parsed.items.length > 0) return parsed;
    } catch {
    }
  }
  return { items: [], maxPage: 1 };
}
async function fetchMovieLinkBdFilter(params) {
  const qs = new URLSearchParams();
  const cleanTokens = (arr) => (arr || []).map((v) => String(v || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "")).filter(Boolean).slice(0, 6);
  for (const c of cleanTokens(params.cats)) qs.append("cat[]", c);
  for (const g of cleanTokens(params.genres)) {
    const mappedGenre = g === "sci-fi" ? "scifi" : g === "sports" ? "sport" : g === "biographical" ? "biography" : g === "historical" ? "history" : g;
    qs.append("genre[]", mappedGenre);
  }
  for (const l of cleanTokens(params.langs)) {
    const mappedLang = l === "hindi-dubbed" || l === "hindidubbed" ? "hindidub" : l === "dual-audio" ? "dual" : l;
    qs.append("lang[]", mappedLang);
  }
  for (const y of cleanTokens(params.years)) {
    if (/^(19|20)\d{2}$/.test(y)) qs.append("yr[]", y);
  }
  const page = Math.max(1, params.page || 1);
  if (page > 1) qs.set("page", String(page));
  const appliedPath = qs.toString() ? `/filter?${qs.toString()}` : "/filter";
  try {
    const { html, finalOrigin } = await fetchFromMirrors(appliedPath, "node-mlbd");
    if (finalOrigin && /movielinkbd\.[a-z]{2,}/i.test(finalOrigin)) {
      activeMovieLinkBdOrigin = finalOrigin;
      SERVER_NODES[1].origin = finalOrigin;
    }
    const parsed = parseMovieCards(html);
    return { items: parsed.items, maxPage: parsed.maxPage || 1, appliedPath };
  } catch {
    void discoverActiveMovieLinkBdOrigin(true);
    return { items: [], maxPage: 1, appliedPath };
  }
}
function mergeCatalogItems(primaryItems, secondaryItems, preferSecondaryFirst = false) {
  const firstList = preferSecondaryFirst ? secondaryItems : primaryItems;
  const secondList = preferSecondaryFirst ? primaryItems : secondaryItems;
  const interleaved = [];
  const maxLen = Math.max(firstList.length, secondList.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < firstList.length) interleaved.push(firstList[i]);
    if (i < secondList.length) interleaved.push(secondList[i]);
  }
  return deduplicateMovieCards(interleaved);
}
var cachedMovieBoxToken = "";
var cachedMovieBoxTokenExpiresAt = 0;
var cachedMovieBoxHomeSections = [];
var cachedMovieBoxHomeExpiresAt = 0;
var cachedMovieBoxHomePayload = null;
var cachedMovieBoxHomePayloadExpiresAt = 0;
var inFlightMovieBoxHomePromise = null;
function extractMovieBoxNuxtDetail(html) {
  try {
    const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
    if (!m?.[1]) return null;
    const arr = JSON.parse(m[1]);
    if (!Array.isArray(arr)) return null;
    const resolve = (idx, depth = 0) => {
      if (depth > 8 || typeof idx !== "number" || idx < 0 || idx >= arr.length) return idx;
      const val = arr[idx];
      if (Array.isArray(val)) {
        if (val[0] === "ShallowReactive" || val[0] === "Reactive" || val[0] === "Ref") {
          return resolve(val[1], depth + 1);
        }
        return val.map((v) => resolve(v, depth + 1));
      }
      if (val && typeof val === "object") {
        const out = {};
        for (const [k, v] of Object.entries(val)) {
          out[k] = resolve(v, depth + 1);
        }
        return out;
      }
      return val;
    };
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v && typeof v === "object" && !Array.isArray(v) && "subject" in v && "resource" in v) {
        const resolved = resolve(i);
        if (resolved?.subject?.subjectId) {
          return { code: 0, message: "ok", data: resolved };
        }
      }
    }
  } catch {
  }
  return null;
}
function mapMovieBoxShelfTitleToMeta(rawTitle) {
  const t = rawTitle.toLowerCase();
  if (t.includes("trending drama")) {
    return { bnTitle: "\u099F\u09CD\u09B0\u09C7\u09A8\u09CD\u09A1\u09BF\u0982 \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE \u09B8\u09BF\u09B0\u09BF\u099C", categoryPath: "/category/trending-drama", badge: "HOT DRAMA" };
  }
  if (t.includes("trending movie")) {
    return { bnTitle: "\u099F\u09CD\u09B0\u09C7\u09A8\u09CD\u09A1\u09BF\u0982 \u09AE\u09C1\u09AD\u09BF (CinePulse Top)", categoryPath: "/type/movies", badge: "TRENDING" };
  }
  if (t.includes("indian cinema") || t.includes("trending india")) {
    return { bnTitle: "\u0987\u09A8\u09CD\u09A1\u09BF\u09DF\u09BE\u09A8 \u09B8\u09BF\u09A8\u09C7\u09AE\u09BE \u099F\u09CD\u09B0\u09C7\u09A8\u09CD\u09A1\u09BF\u0982", categoryPath: "/category/indian-cinema", badge: "INDIA TOP" };
  }
  if (t.includes("bengali")) {
    return { bnTitle: "\u099F\u09CD\u09B0\u09C7\u09A8\u09CD\u09A1\u09BF\u0982 \u09AC\u09BE\u0982\u09B2\u09BE \u09AE\u09C1\u09AD\u09BF \u0993 \u09A8\u09BE\u099F\u0995", categoryPath: "/language/bangla", badge: "BANGLA HIT" };
  }
  if (t.includes("bollywood")) {
    return { bnTitle: "\u09AC\u09B2\u09BF\u0989\u09A1 \u09B9\u09BF\u09A8\u09CD\u09A6\u09BF \u09AE\u09C1\u09AD\u09BF", categoryPath: "/bollywood", badge: "BOLLYWOOD" };
  }
  if (t.includes("south indian")) {
    return { bnTitle: "\u09B8\u09BE\u0989\u09A5 \u0987\u09A8\u09CD\u09A1\u09BF\u09DF\u09BE\u09A8 \u09AC\u09CD\u09B2\u0995\u09AC\u09BE\u09B8\u09CD\u099F\u09BE\u09B0", categoryPath: "/southIndian", badge: "SOUTH DUB" };
  }
  if (t.includes("hollywood") || t.includes("trending western")) {
    return { bnTitle: "\u09B9\u09B2\u09BF\u0989\u09A1 \u09AC\u09CD\u09B2\u0995\u09AC\u09BE\u09B8\u09CD\u099F\u09BE\u09B0 \u09AE\u09C1\u09AD\u09BF", categoryPath: "/language/english", badge: "HOLLYWOOD" };
  }
  if (t.includes("short tv") || t.includes("shorttv")) {
    return { bnTitle: "\u09B9\u099F \u09B6\u09B0\u09CD\u099F \u099F\u09BF\u09AD\u09BF \u0993 \u09AE\u09BF\u09A8\u09BF \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE", categoryPath: "/category/short-tv", badge: "SHORT TV" };
  }
  if (t.includes("c-drama")) {
    return { bnTitle: "\u099A\u09BE\u09DF\u09A8\u09BF\u099C \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE \u0993 \u09B8\u09BF\u09B0\u09BF\u099C", categoryPath: "/language/chinese", badge: "C-DRAMA" };
  }
  if (t.includes("asian drama") || t.includes("k-drama") || t.includes("thai-drama") || t.includes("filipino drama")) {
    return { bnTitle: "\u0995\u09CB\u09B0\u09BF\u09DF\u09BE\u09A8 \u0993 \u098F\u09B6\u09BF\u09DF\u09BE\u09A8 \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE", categoryPath: "/drama", badge: "ASIAN DRAMA" };
  }
  if (t.includes("western tv")) {
    return { bnTitle: "\u0993\u09DF\u09C7\u09B8\u09CD\u099F\u09BE\u09B0\u09CD\u09A8 \u0993 \u09B9\u09B2\u09BF\u0989\u09A1 \u099F\u09BF\u09AD\u09BF \u09B6\u09CB", categoryPath: "/category/western-tv", badge: "WESTERN TV" };
  }
  if (t.includes("anime in hindi")) {
    return { bnTitle: "\u09B9\u09BF\u09A8\u09CD\u09A6\u09BF \u09A1\u09BE\u09AC\u09BF\u0982 \u0985\u09CD\u09AF\u09BE\u09A8\u09BF\u09AE\u09C7", categoryPath: "/category/anime-hindi", badge: "HINDI ANIME" };
  }
  if (t.includes("animated film")) {
    return { bnTitle: "\u0985\u09CD\u09AF\u09BE\u09A8\u09BF\u09AE\u09C7\u09B6\u09A8 \u09AE\u09C1\u09AD\u09BF", categoryPath: "/genre/animation", badge: "ANIMATION" };
  }
  if (t.includes("popular anime") || t.includes("anime")) {
    return { bnTitle: "\u099C\u09A8\u09AA\u09CD\u09B0\u09BF\u09DF \u0985\u09CD\u09AF\u09BE\u09A8\u09BF\u09AE\u09C7 \u09B8\u09BF\u09B0\u09BF\u099C", categoryPath: "/anime", badge: "ANIME" };
  }
  if (t.includes("horror") || t.includes("frights")) {
    return { bnTitle: "\u09B9\u09B0\u09B0 \u0993 \u09AD\u09CC\u09A4\u09BF\u0995 \u09AE\u09C1\u09AD\u09BF", categoryPath: "/genre/horror", badge: "HORROR" };
  }
  if (t.includes("monster") || t.includes("titan")) {
    return { bnTitle: "\u09B8\u09BE\u09DF\u09C7\u09A8\u09CD\u09B8 \u09AB\u09BF\u0995\u09B6\u09A8 \u0993 \u09AB\u09CD\u09AF\u09BE\u09A8\u09CD\u099F\u09BE\u09B8\u09BF", categoryPath: "/genre/sci-fi", badge: "SCI-FI" };
  }
  if (t.includes("recently added") || t.includes("movie new release")) {
    return { bnTitle: "\u09B8\u09A6\u09CD\u09AF \u09AE\u09C1\u0995\u09CD\u09A4\u09BF\u09AA\u09CD\u09B0\u09BE\u09AA\u09CD\u09A4 \u09A8\u09A4\u09C1\u09A8 \u09AE\u09C1\u09AD\u09BF", categoryPath: "/type/movies", badge: "NEW MOVIE" };
  }
  if (t.includes("tv series new release")) {
    return { bnTitle: "\u09A8\u09A4\u09C1\u09A8 \u099F\u09BF\u09AD\u09BF \u0993 \u0993\u09DF\u09C7\u09AC \u09B8\u09BF\u09B0\u09BF\u099C", categoryPath: "/type/series", badge: "NEW SERIES" };
  }
  if (t.includes("punjabi")) {
    return { bnTitle: "\u09B8\u09C7\u09B0\u09BE \u09AA\u09BE\u099E\u09CD\u099C\u09BE\u09AC\u09BF \u09AE\u09C1\u09AD\u09BF", categoryPath: "/language/punjabi", badge: "PUNJABI" };
  }
  if (t.includes("indian drama")) {
    return { bnTitle: "\u0987\u09A8\u09CD\u09A1\u09BF\u09DF\u09BE\u09A8 \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE \u0993 \u09B8\u09BF\u09B0\u09BF\u09DF\u09BE\u09B2", categoryPath: "/category/indian-drama", badge: "INDIAN DRAMA" };
  }
  if (t.includes("arabic")) {
    return { bnTitle: "\u0986\u09B0\u09AC\u09BF \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE \u0993 \u09B8\u09BF\u09B0\u09BF\u099C", categoryPath: "/category/arabic-drama", badge: "ARABIC" };
  }
  if (t.includes("ramadan")) {
    return { bnTitle: "\u09B0\u09AE\u099C\u09BE\u09A8 \u09B8\u09CD\u09AA\u09C7\u09B6\u09BE\u09B2 \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE", categoryPath: "/category/arabic-drama", badge: "SPECIAL" };
  }
  return { bnTitle: rawTitle, categoryPath: "/type/movies" };
}
var inFlightTokenPromise = null;
var MOVIEBOX_BD_GEO_HEADERS = {
  "X-Forwarded-For": "103.106.238.10",
  "X-Real-IP": "103.106.238.10",
  "X-Client-Info": JSON.stringify({ timezone: "Asia/Dhaka", country: "BD" }),
  "Accept-Language": "en-US,en;q=0.9,bn-BD;q=0.8,hi;q=0.7"
};
function generateMovieBoxClientToken2() {
  const ts = Math.floor(Date.now() / 1e3);
  const rev = String(ts).split("").reverse().join("");
  const hash = crypto5.createHash("md5").update(rev).digest("hex");
  return `${ts},${hash}`;
}
async function getMovieBoxBearerToken(needHomeSections = false) {
  if (cachedMovieBoxToken && cachedMovieBoxTokenExpiresAt > Date.now() && (!needHomeSections || cachedMovieBoxHomeSections.length > 0 && cachedMovieBoxHomeExpiresAt > Date.now())) {
    return cachedMovieBoxToken;
  }
  if (inFlightTokenPromise) {
    return inFlightTokenPromise;
  }
  inFlightTokenPromise = (async () => {
    try {
      if (!cachedMovieBoxToken || cachedMovieBoxTokenExpiresAt <= Date.now()) {
        const pkgEndpoints = [
          `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox`,
          `${MOVIEBOX_ORIGIN}/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox`
        ];
        for (const pkgUrl of pkgEndpoints) {
          try {
            const pkgRes = await fetch(pkgUrl, {
              headers: {
                Accept: "application/json",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
                Referer: "https://movie-box.co/?utm_source=mb_app_inner_btmtip",
                ...MOVIEBOX_BD_GEO_HEADERS,
                "X-Client-Token": generateMovieBoxClientToken2(),
                "X-Vip-Restrict": "0",
                "X-No-High-Risk-Restrict": "1",
                "X-Request-Lang": "en"
              },
              signal: AbortSignal.timeout(2500)
            });
            const xUser = pkgRes.headers.get("x-user") || pkgRes.headers.get("x-user-info");
            if (xUser) {
              const parsed = JSON.parse(xUser);
              if (parsed?.token) {
                cachedMovieBoxToken = String(parsed.token);
                cachedMovieBoxTokenExpiresAt = Date.now() + 2 * 36e5;
                break;
              }
            }
          } catch {
          }
        }
      }
      const shouldFetchSsr = needHomeSections && (cachedMovieBoxHomeSections.length === 0 || cachedMovieBoxHomeExpiresAt <= Date.now());
      const ssrPromise = Promise.resolve([]);
      let bffOps = [];
      if (shouldFetchSsr) {
        const homeEndpoints = [
          `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/home?host=movie-box.co`,
          `${MOVIEBOX_ORIGIN}/wefeed-h5api-bff/home?host=movie-box.co`
        ];
        for (const endpoint of homeEndpoints) {
          try {
            const headers = {
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
              Accept: "application/json",
              Referer: "https://movie-box.co/?utm_source=mb_app_inner_btmtip",
              ...MOVIEBOX_BD_GEO_HEADERS,
              "X-Vip-Restrict": "0",
              "X-No-High-Risk-Restrict": "1",
              "X-Request-Lang": "en"
            };
            if (cachedMovieBoxToken) {
              headers.Authorization = `Bearer ${cachedMovieBoxToken}`;
            } else {
              headers["X-Client-Token"] = generateMovieBoxClientToken2();
            }
            const res = await fetch(endpoint, {
              headers,
              signal: AbortSignal.timeout(3e3)
            });
            const xUser = res.headers.get("x-user") || res.headers.get("x-user-info");
            if (xUser) {
              try {
                const parsed = JSON.parse(xUser);
                if (parsed?.token) {
                  cachedMovieBoxToken = String(parsed.token);
                  cachedMovieBoxTokenExpiresAt = Date.now() + 2 * 36e5;
                }
              } catch {
              }
            }
            if (res.ok) {
              const json = await res.json().catch(() => null);
              const ops = Array.isArray(json?.data?.operatingList) ? json.data.operatingList : [];
              if (ops.length > 0) {
                bffOps = ops;
                break;
              }
            }
          } catch {
          }
        }
      }
      if (!cachedMovieBoxTokenExpiresAt || cachedMovieBoxTokenExpiresAt <= Date.now()) {
        cachedMovieBoxTokenExpiresAt = Date.now() + 15 * 6e4;
      }
      const ssrOps = await ssrPromise;
      const combinedOps = [...ssrOps, ...bffOps];
      if (combinedOps.length > 0) {
        const seenTitles = /* @__PURE__ */ new Set();
        const sections = [];
        for (const op of combinedOps) {
          const title = String(op?.title || "").trim();
          const type = String(op?.type || "").trim();
          const subjects = Array.isArray(op?.subjects) ? op.subjects : Array.isArray(op?.banner?.items) ? op.banner.items : [];
          if (!subjects.length) continue;
          const key = `${type}::${title.toLowerCase()}`;
          if (seenTitles.has(key)) continue;
          seenTitles.add(key);
          sections.push({ title, type, subjects });
        }
        if (sections.length > 0) {
          cachedMovieBoxHomeSections = sections;
          cachedMovieBoxHomeExpiresAt = Date.now() + 3e5;
        }
      }
      return cachedMovieBoxToken;
    } finally {
      inFlightTokenPromise = null;
    }
  })();
  return inFlightTokenPromise;
}
async function fetchMovieBoxHomePayload() {
  if (cachedMovieBoxHomePayload && cachedMovieBoxHomePayloadExpiresAt > Date.now()) {
    return cachedMovieBoxHomePayload;
  }
  if (cachedMovieBoxHomePayload) {
    if (!inFlightMovieBoxHomePromise) {
      void (async () => {
        try {
          cachedMovieBoxHomePayloadExpiresAt = Date.now() + 3e4;
          await fetchMovieBoxHomePayloadFresh();
        } catch {
        }
      })();
    }
    return cachedMovieBoxHomePayload;
  }
  if (inFlightMovieBoxHomePromise) {
    return inFlightMovieBoxHomePromise;
  }
  return fetchMovieBoxHomePayloadFresh();
}
async function fetchMovieBoxHomePayloadFresh() {
  if (inFlightMovieBoxHomePromise) {
    return inFlightMovieBoxHomePromise;
  }
  const task = (async () => {
    try {
      const [mbApiHomeJson, ssrHtmlFallback] = await Promise.all([
        fetch(`${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/home?host=movie-box.co`, {
          headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            Referer: "https://movie-box.co/",
            ...MOVIEBOX_BD_GEO_HEADERS,
            "X-Request-Lang": "en"
          },
          signal: AbortSignal.timeout(4e3)
        }).then((r) => r.ok ? r.json() : null).catch(() => null),
        getMovieBoxBearerToken().catch(() => "")
      ]);
      let ssrOps = Array.isArray(mbApiHomeJson?.data?.operatingList) ? mbApiHomeJson.data.operatingList : [];
      if (ssrOps.length === 0) {
        const altHomeJson = await fetch(`${MOVIEBOX_ORIGIN}/wefeed-h5api-bff/home?host=movie-box.co`, {
          headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            Referer: "https://movie-box.co/",
            ...MOVIEBOX_BD_GEO_HEADERS,
            "X-Request-Lang": "en"
          },
          signal: AbortSignal.timeout(4e3)
        }).then((r) => r.ok ? r.json() : null).catch(() => null);
        ssrOps = Array.isArray(altHomeJson?.data?.operatingList) ? altHomeJson.data.operatingList : [];
      }
      void ssrHtmlFallback;
      const banners = [];
      const seenBannerIds = /* @__PURE__ */ new Set();
      const comingSoon = [];
      const seenComingIds = /* @__PURE__ */ new Set();
      const shelves = [];
      const seenShelfIds = /* @__PURE__ */ new Set();
      const defaultQuickCategories = [
        {
          id: "qc-bengali",
          title: "Bengali Movies",
          bnTitle: "\u09AC\u09BE\u0982\u09B2\u09BE \u09AE\u09C1\u09AD\u09BF \u0993 \u09A8\u09BE\u099F\u0995",
          image: "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_4g8viv1792499980.jpg",
          path: "/language/bangla"
        },
        {
          id: "qc-bollywood",
          title: "Bollywood",
          bnTitle: "\u09AC\u09B2\u09BF\u0989\u09A1 \u09B9\u09BF\u09A8\u09CD\u09A6\u09BF",
          image: "https://pbcdnw.aoneroom.com/image/2025/01/13/95be398605ce21b60efbe7e7a5bf9fc2.png",
          path: "/bollywood"
        },
        {
          id: "qc-south",
          title: "South Indian",
          bnTitle: "\u09B8\u09BE\u0989\u09A5 \u0987\u09A8\u09CD\u09A1\u09BF\u09DF\u09BE\u09A8",
          image: "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_06g5z71792073020.jpg",
          path: "/southIndian"
        },
        {
          id: "qc-hollywood",
          title: "Hollywood",
          bnTitle: "\u09B9\u09B2\u09BF\u0989\u09A1 \u09AE\u09C1\u09AD\u09BF",
          image: "https://pbcdnw.aoneroom.com/image/2025/01/13/683063a45b61be3be1f9d7ef9b2d3072.png",
          path: "/language/english"
        },
        {
          id: "qc-kdrama",
          title: "K-Drama",
          bnTitle: "\u0995\u09CB\u09B0\u09BF\u09DF\u09BE\u09A8 \u09A1\u09CD\u09B0\u09BE\u09AE\u09BE",
          image: "https://pbcdnw.aoneroom.com/image/2025/01/13/1e5ef9bffd0b731d7eb4ef2c96ef7c77.png",
          path: "/drama"
        },
        {
          id: "qc-anime",
          title: "Anime in Hindi",
          bnTitle: "\u09B9\u09BF\u09A8\u09CD\u09A6\u09BF \u0993 \u099C\u09BE\u09AA\u09BE\u09A8\u09BF\u099C \u0985\u09CD\u09AF\u09BE\u09A8\u09BF\u09AE\u09C7",
          image: "https://image.tmdb.org/t/p/original/n8rforZjHAB9uxqbwy7g6EdertA.jpg",
          path: "/category/anime-hindi"
        },
        {
          id: "qc-western",
          title: "Western TV",
          bnTitle: "\u0993\u09DF\u09C7\u09B8\u09CD\u099F\u09BE\u09B0\u09CD\u09A8 \u099F\u09BF\u09AD\u09BF",
          image: "https://pbcdnw.aoneroom.com/image/2025/01/13/3f4884c8e0f1fd7c92a4bf2c4a6b5e81.png",
          path: "/category/western-tv"
        }
      ];
      const liveSports = [];
      const isAfricanOrPromoSubject = (rawSubj, cardTitle) => {
        const country = String(rawSubj?.countryName || "").trim();
        const genre = String(rawSubj?.genre || "").trim();
        if (/\b(?:nigeria|ghana|kenya|tanzania|uganda|zimbabwe|cameroon|senegal|ethiopia|south\s*africa)\b/i.test(country)) {
          return true;
        }
        if (/\bnollywood\b/i.test(genre)) return true;
        if (/\b(?:get\s+free\s+premium|invite\s+friends|join\s+moviebox|download\s+app|vip\s+pass|tyler\s*perry|kwa\s*baba|jenifa|nollywood|the\s+gospel\s+of\s+christmas)\b|\[tagalog\]/i.test(
          cardTitle
        )) {
          return true;
        }
        return false;
      };
      const normalizeShelfKey = (rawTitle) => rawTitle.replace(/[^\p{L}\p{N}\s]+/gu, " ").toLowerCase().replace(/\bthe\b/g, "").replace(/\s+/g, " ").trim();
      for (const op of ssrOps) {
        const opType = String(op?.type || "").trim();
        const opTitle = String(op?.title || "").trim();
        if (opType === "BANNER" && Array.isArray(op?.banner?.items)) {
          for (let idx = 0; idx < op.banner.items.length; idx++) {
            const raw = op.banner.items[idx];
            const hasRealSubj = Boolean(raw?.subject && typeof raw.subject === "object");
            const rawSubj = hasRealSubj ? raw.subject : raw;
            const sid = String(rawSubj?.subjectId || raw?.subjectId || "").trim();
            if (!sid || sid === "0" || Number(raw?.subjectType) === 0 || seenBannerIds.has(sid)) continue;
            const bTitle = String(rawSubj?.title || raw?.title || "").trim();
            if (isAfricanOrPromoSubject(rawSubj, bTitle)) continue;
            seenBannerIds.add(sid);
            const card = mapMovieBoxItemToCard(
              {
                ...rawSubj,
                subjectId: sid,
                title: rawSubj?.title || raw?.title,
                detailPath: rawSubj?.detailPath || raw?.detailPath,
                cover: raw?.image || rawSubj?.cover
              },
              idx
            );
            if (card) banners.push(card);
          }
        } else if (opType === "APPOINTMENT_LIST" && Array.isArray(op?.subjects)) {
          for (const raw of op.subjects) {
            const sid = String(raw?.subjectId || "").trim();
            const title = String(raw?.title || "").trim();
            const poster = String(raw?.cover?.url || "").trim();
            if (!sid || !title || !poster || seenComingIds.has(sid)) continue;
            if (isAfricanOrPromoSubject(raw, title)) continue;
            seenComingIds.add(sid);
            const detailSlug = String(raw?.detailPath || title).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
            const releaseDate = String(raw?.releaseDate || raw?.appointmentDate || "").trim();
            let releaseBadge = releaseDate;
            if (/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) {
              const dt = /* @__PURE__ */ new Date(`${releaseDate}T00:00:00Z`);
              if (!isNaN(dt.getTime())) {
                releaseBadge = dt.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  timeZone: "UTC"
                });
              }
            }
            comingSoon.push({
              id: `mb_coming_${sid}`,
              title,
              releaseDate,
              releaseBadge: releaseBadge || "Coming Soon",
              bookedCount: Number(raw?.appointmentCnt) || 120,
              poster,
              path: `/mb/${sid}/${detailSlug || "movie"}`,
              genre: String(raw?.genre || "Action, Drama"),
              country: String(raw?.countryName || "")
            });
          }
        } else if (opType === "SUBJECTS_MOVIE" && Array.isArray(op?.subjects) && opTitle) {
          const shelfKey = normalizeShelfKey(opTitle);
          if (!shelfKey || seenShelfIds.has(shelfKey) || /nollywood|ghallywood|black\s*shows|bet\+|banner_africa|\bafrica(?:n)?\b|swahili|yoruba|hausa|filipino|tagalog|patok\s*na|bl\s*story|bl\s*series|girls'?[\s]*love|sport|football|cricket|mango|manga/i.test(
            opTitle.toLowerCase()
          )) {
            continue;
          }
          const cards = [];
          const seenCardIds = /* @__PURE__ */ new Set();
          for (let idx = 0; idx < op.subjects.length; idx++) {
            const raw = op.subjects[idx];
            if (isAfricanOrPromoSubject(raw, String(raw?.title || ""))) continue;
            const card = mapMovieBoxItemToCard(raw, idx);
            if (card && !seenCardIds.has(card.id)) {
              seenCardIds.add(card.id);
              cards.push(card);
            }
          }
          if (cards.length > 0) {
            seenShelfIds.add(shelfKey);
            const meta = mapMovieBoxShelfTitleToMeta(opTitle);
            shelves.push({
              id: `mb-shelf-${shelfKey.replace(/[^a-z0-9]+/g, "-")}`,
              title: opTitle,
              bnTitle: meta.bnTitle,
              categoryPath: meta.categoryPath,
              badge: meta.badge,
              items: cards.slice(0, 18)
            });
          }
        }
      }
      if (shelves.length === 0 && cachedMovieBoxHomeSections.length > 0) {
        for (const sec of cachedMovieBoxHomeSections) {
          if (sec.type !== "SUBJECTS_MOVIE" || !sec.title) continue;
          const shelfKey = normalizeShelfKey(sec.title);
          if (!shelfKey || seenShelfIds.has(shelfKey) || /nollywood|ghallywood|black\s*shows|bet\+|banner_africa|\bafrica(?:n)?\b|swahili|yoruba|hausa|bl\s*story|sport|football|cricket|mango|manga/i.test(
            shelfKey
          )) {
            continue;
          }
          const cards = [];
          for (let idx = 0; idx < sec.subjects.length; idx++) {
            const raw = sec.subjects[idx];
            if (isAfricanOrPromoSubject(raw, String(raw?.title || ""))) continue;
            const card = mapMovieBoxItemToCard(raw, idx);
            if (card) cards.push(card);
          }
          if (cards.length > 0) {
            seenShelfIds.add(shelfKey);
            const meta = mapMovieBoxShelfTitleToMeta(sec.title);
            shelves.push({
              id: `mb-shelf-${shelfKey.replace(/[^a-z0-9]+/g, "-")}`,
              title: sec.title,
              bnTitle: meta.bnTitle,
              categoryPath: meta.categoryPath,
              badge: meta.badge,
              items: cards.slice(0, 18)
            });
          }
        }
      }
      const hasShelfMatching = (pattern) => shelves.some((s) => pattern.test(s.title.toLowerCase()));
      const regionalCuratedSpecs = [
        {
          key: "trending bengali movies",
          existsRx: /bengali|bangla/i,
          title: "New Bengali Movies & Natok",
          bnTitle: "\u09A8\u09A4\u09C1\u09A8 \u09AC\u09BE\u0982\u09B2\u09BE \u09AE\u09C1\u09AD\u09BF \u0993 \u09A8\u09BE\u099F\u0995",
          categoryPath: "/language/bangla",
          badge: "BANGLA HIT",
          path: "/language/bangla"
        },
        {
          key: "bollywood movie",
          existsRx: /bollywood/i,
          title: "Bollywood",
          bnTitle: "\u09AC\u09B2\u09BF\u0989\u09A1 \u0993 \u0987\u09A8\u09CD\u09A1\u09BF\u09DF\u09BE\u09A8 \u09B8\u09BF\u09A8\u09C7\u09AE\u09BE",
          categoryPath: "/bollywood",
          badge: "BOLLYWOOD",
          path: "/bollywood"
        },
        {
          key: "south indian movie",
          existsRx: /south\s*indian/i,
          title: "South Indian",
          bnTitle: "\u09B8\u09BE\u0989\u09A5 \u0987\u09A8\u09CD\u09A1\u09BF\u09DF\u09BE\u09A8 \u0993 \u09B9\u09BF\u09A8\u09CD\u09A6\u09BF \u09A1\u09BE\u09AC\u09BF\u0982",
          categoryPath: "/southIndian",
          badge: "SOUTH DUB",
          path: "/southIndian"
        }
      ];
      const missingRegional = regionalCuratedSpecs.filter((sp) => !hasShelfMatching(sp.existsRx));
      const [regSettled, mlbdBanglaRes, mlbdLatestRes] = await Promise.all([
        missingRegional.length > 0 ? Promise.allSettled(missingRegional.map((sp) => fetchMovieBoxCatalog(sp.path, 1, ""))) : Promise.resolve([]),
        Promise.race([
          fetchMovieLinkBdCatalog("/language/bangla", 1, ""),
          new Promise(
            (resolve) => setTimeout(() => resolve({ items: [], maxPage: 1 }), 2800)
          )
        ]).catch(() => ({ items: [], maxPage: 1 })),
        Promise.race([
          fetchMovieLinkBdCatalog("/", 1, ""),
          new Promise(
            (resolve) => setTimeout(() => resolve({ items: [], maxPage: 1 }), 2800)
          )
        ]).catch(() => ({ items: [], maxPage: 1 }))
      ]);
      for (let i = 0; i < missingRegional.length; i++) {
        const sp = missingRegional[i];
        const r = regSettled[i];
        const mbList = r && r.status === "fulfilled" ? r.value.items : [];
        const combinedItems = sp.key === "trending bengali movies" && mlbdBanglaRes.items.length > 0 ? mergeCatalogItems(mbList, mlbdBanglaRes.items, true).slice(0, 18) : mbList.slice(0, 18);
        if (combinedItems.length > 0) {
          seenShelfIds.add(sp.key);
          shelves.push({
            id: `mb-shelf-${sp.key.replace(/[^a-z0-9]+/g, "-")}`,
            title: sp.title,
            bnTitle: sp.bnTitle,
            categoryPath: sp.categoryPath,
            badge: sp.badge,
            items: combinedItems
          });
        }
      }
      if (mlbdLatestRes.items.length > 0 && !seenShelfIds.has("bangla & south asia latest")) {
        seenShelfIds.add("bangla & south asia latest");
        shelves.push({
          id: "mlbd-shelf-latest-uploads",
          title: "Latest Bangla & Hindi Uploads",
          bnTitle: "\u09A8\u09A4\u09C1\u09A8 \u09AC\u09BE\u0982\u09B2\u09BE, \u099A\u09B0\u09CD\u0995\u09BF \u0993 \u09B9\u09BF\u09A8\u09CD\u09A6\u09BF \u09B0\u09BF\u09B2\u09BF\u099C",
          categoryPath: "/new-uploads",
          badge: "NEW UPLOAD",
          items: mlbdLatestRes.items.slice(0, 18)
        });
      }
      const priorityOrder = [
        "trending now",
        "cinema",
        "top series",
        "new bengali",
        "bollywood",
        "south indian",
        "latest bangla",
        "hollywood",
        "top anime",
        "indian drama",
        "k-drama",
        "c-drama",
        "hot short tv",
        "western tv"
      ];
      shelves.sort((a, b) => {
        const ia = priorityOrder.findIndex((k) => a.title.toLowerCase().includes(k));
        const ib = priorityOrder.findIndex((k) => b.title.toLowerCase().includes(k));
        const sa = ia === -1 ? 999 : ia;
        const sb = ib === -1 ? 999 : ib;
        return sa - sb;
      });
      const payload = {
        ok: true,
        banners: banners.slice(0, 12),
        liveSports,
        quickCategories: defaultQuickCategories,
        comingSoon: comingSoon.slice(0, 18),
        sections: shelves
      };
      if (shelves.length > 0) {
        cachedMovieBoxHomePayload = payload;
        cachedMovieBoxHomePayloadExpiresAt = Date.now() + 6e5;
      }
      return payload;
    } finally {
      inFlightMovieBoxHomePromise = null;
    }
  })();
  inFlightMovieBoxHomePromise = task;
  return task;
}
function getMovieBoxHomeOperatingSubjects(rawPath) {
  if (!cachedMovieBoxHomeSections.length) return [];
  const p = (rawPath || "/").toLowerCase().replace(/\/page\/\d+\/?$/, "").replace(/\/+$/, "") || "/";
  const matched = [];
  for (const sec of cachedMovieBoxHomeSections) {
    const t = sec.title.toLowerCase();
    if (/nollywood|black\s*shows|bet\+|banner_africa|bl\s*story|bl\s*series|girls\s*love|sport|football|cricket|mango|manga/i.test(t)) {
      continue;
    }
    const isMatch = p === "/" || p === "/hot-dhamaka" || p === "/category/trending-drama" && t.includes("trending drama") || p === "/category/indian-cinema" && (t.includes("indian cinema") || t.includes("trending india")) || p === "/category/short-tv" && (t.includes("short tv") || t.includes("shorttv")) || p === "/category/western-tv" && t.includes("western tv") || p === "/category/anime-hindi" && t.includes("anime in hindi") || p === "/category/indian-drama" && t.includes("indian drama") || p === "/category/arabic-drama" && (t.includes("arabic") || t.includes("ramadan")) || (p === "/language/bangla" || p.includes("bengali")) && t.includes("bengali") || p === "/bollywood" && t.includes("bollywood") || p === "/southindian" && t.includes("south indian") || p === "/language/punjabi" && t.includes("punjabi") || p === "/language/english" && (t.includes("hollywood") || t.includes("trending western")) || p === "/anime" && (t.includes("animeverse") || t.includes("popular anime")) || p === "/genre/animation" && t.includes("animated film") || (p === "/drama" || p === "/language/korean") && (t.includes("k-drama") || t.includes("asian drama")) || p === "/language/chinese" && t.includes("c-drama") || p === "/genre/horror" && (t.includes("horror") || t.includes("frights"));
    if (isMatch) {
      matched.push(...sec.subjects);
    }
  }
  return matched;
}
function mapCategoryToMovieBoxFilter(rawPath, page = 1) {
  const p = (rawPath || "/").toLowerCase().replace(/\/page\/\d+\/?$/, "").replace(/\/+$/, "") || "/";
  const payload = {
    page,
    perPage: 28,
    channelId: 1,
    // Default: Movies
    sort: "Hottest"
  };
  if (p === "/" || p === "/hot-dhamaka" || p === "/mostwatch/7d") {
    payload.channelId = 1;
    payload.sort = "Hottest";
  } else if (p === "/type/movies" || p === "/movies" || p === "/web/movie") {
    payload.channelId = 1;
    payload.sort = "Latest";
  } else if (p === "/type/series" || p === "/ongoing" || p === "/web/tv-series") {
    payload.channelId = 2;
    payload.sort = p === "/ongoing" ? "Latest" : "Hottest";
  } else if (p === "/web/midnight" || p === "/midnight" || p === "/short-tv" || p === "/category/short-tv") {
    payload.channelId = 7;
    payload.sort = "Hottest";
  } else if (p === "/web/animated-series" || p === "/animated-series") {
    payload.channelId = 1006;
    payload.sort = "Hottest";
  } else if (p === "/new-uploads" || p === "/new-releases" || p === "/upcoming") {
    payload.channelId = 1;
    payload.sort = "Latest";
  } else if (p === "/collection/bangla-web-series") {
    payload.channelId = 2;
    payload.country = "Bangladesh";
    payload.sort = "Hottest";
  } else if (p === "/collection/top-rated-hindi-dubbed-action") {
    payload.channelId = 1;
    payload.classify = "Hindi dub";
    payload.genre = "Action";
    payload.sort = "Hottest";
  } else if (p === "/collection/korean-drama-must-watch") {
    payload.channelId = 2;
    payload.country = "Korea";
    payload.sort = "Hottest";
  } else if (p === "/category/trending-drama") {
    payload.channelId = 2;
    payload.sort = "Hottest";
  } else if (p === "/category/indian-cinema") {
    payload.channelId = 1;
    payload.country = "India";
    payload.sort = "Hottest";
  } else if (p === "/category/western-tv") {
    payload.channelId = 2;
    payload.country = "United States";
    payload.sort = "Hottest";
  } else if (p === "/category/anime-hindi") {
    payload.channelId = 2;
    payload.genre = "Anime";
    payload.classify = "Hindi dub";
    payload.sort = "Hottest";
  } else if (p === "/category/indian-drama") {
    payload.channelId = 2;
    payload.country = "India";
    payload.sort = "Hottest";
  } else if (p === "/category/arabic-drama") {
    payload.channelId = 2;
    payload.country = "Egypt";
    payload.sort = "Hottest";
  } else if (p === "/anime") {
    payload.channelId = 2;
    payload.genre = "Anime";
    payload.sort = "Hottest";
  } else if (p.includes("animation") || p.includes("family")) {
    payload.channelId = 1006;
    payload.sort = "Hottest";
  } else if (p.includes("bangla-dubbed")) {
    payload.channelId = 1;
    payload.classify = "Bengali dub";
  } else if (p.includes("bangla")) {
    payload.channelId = p.includes("series") || p.includes("natok") ? 2 : 1;
    payload.country = "Bangladesh";
  } else if (p.includes("drama") || p.includes("korean")) {
    payload.channelId = 2;
    payload.country = "Korea";
    payload.sort = "Hottest";
  } else if (p.includes("chinese")) {
    payload.channelId = 2;
    payload.country = "China";
  } else if (p.includes("japanese")) {
    payload.channelId = 2;
    payload.country = "Japan";
  } else if (p.includes("turkish")) {
    payload.channelId = 2;
    payload.country = "Turkey";
  } else if (p.includes("hindi-dubbed") || p.includes("dual-audio")) {
    payload.channelId = 1;
    payload.classify = "Hindi dub";
  } else if (p.includes("south")) {
    payload.channelId = 1;
    payload.country = "India";
    payload.classify = "Hindi dub";
    payload.sort = "Hottest";
  } else if (p.includes("bollywood") || p.includes("hindi")) {
    payload.channelId = 1;
    payload.country = "India";
    payload.sort = "Hottest";
  } else if (p.includes("tamil") || p.includes("telugu") || p.includes("malayalam") || p.includes("kannada") || p.includes("punjabi") || p.includes("gujrati") || p.includes("marathi")) {
    payload.channelId = 1;
    payload.country = "India";
  } else if (p.includes("english") || p.includes("hollywood") || p.includes("mcu") || p.includes("dc-universe")) {
    payload.channelId = 1;
    payload.country = "United States";
  } else if (p.includes("indonesian")) {
    payload.channelId = 1;
    payload.country = "Indonesia";
  } else if (p.includes("spanish")) {
    payload.channelId = 1;
    payload.country = "Spain";
  } else if (p.includes("french")) {
    payload.channelId = 1;
    payload.country = "France";
  } else if (p.includes("italian")) {
    payload.channelId = 1;
    payload.country = "Italy";
  } else if (p.includes("malaysian")) {
    payload.channelId = 1;
    payload.country = "Malaysia";
  } else if (p.includes("adult18plus")) {
    payload.channelId = 1;
    payload.genre = "Romance";
    payload.sort = "Hottest";
  } else if (p.includes("action") || p.includes("superhero")) {
    payload.channelId = 1;
    payload.genre = "Action";
  } else if (p.includes("thriller") || p.includes("suspense") || p.includes("survival")) {
    payload.channelId = 1;
    payload.genre = "Thriller";
  } else if (p.includes("horror")) {
    payload.channelId = 1;
    payload.genre = "Horror";
  } else if (p.includes("romance")) {
    payload.channelId = 1;
    payload.genre = "Romance";
  } else if (p.includes("comedy")) {
    payload.channelId = 1;
    payload.genre = "Comedy";
  } else if (p.includes("crime")) {
    payload.channelId = 1;
    payload.genre = "Crime";
  } else if (p.includes("sci-fi")) {
    payload.channelId = 1;
    payload.genre = "Sci-Fi";
  } else if (p.includes("adventure")) {
    payload.channelId = 1;
    payload.genre = "Adventure";
  } else if (p.includes("fantasy")) {
    payload.channelId = 1;
    payload.genre = "Fantasy";
  } else if (p.includes("mystery")) {
    payload.channelId = 1;
    payload.genre = "Mystery";
  } else if (p.includes("historical")) {
    payload.channelId = 1;
    payload.genre = "History";
  } else if (p.includes("war")) {
    payload.channelId = 1;
    payload.genre = "War";
  } else if (p.includes("documentary")) {
    payload.channelId = 1;
    payload.genre = "Documentary";
  } else if (p.includes("biographical")) {
    payload.channelId = 1;
    payload.genre = "Biography";
  } else if (p.includes("music")) {
    payload.channelId = 1;
    payload.genre = "Music";
  }
  return payload;
}
function mapMovieBoxItemToCard(raw, index = 0) {
  if (!raw || !raw.subjectId || !raw.title) return null;
  const rawSubjectType = Number(raw.subjectType) || 1;
  if (rawSubjectType === 9 || rawSubjectType === 6) return null;
  const rawTitleCheck = String(raw.title).trim();
  const rawDurationSec = Number(raw.duration || 0) || 0;
  if (/\b(?:lyrical|full\s*video\s*song|official\s*(?:music\s*)?video|video\s*song|audio\s*song|jukebox|dj\s*remix|\(remix\)|promo\s*song|theme\s*song|ost\s*video)\b/i.test(
    rawTitleCheck
  ) || (rawTitleCheck.match(/\|/g) || []).length >= 3 && rawDurationSec > 0 && rawDurationSec < 1200 || (rawTitleCheck.match(/\|/g) || []).length >= 4) {
    return null;
  }
  const subjectId = String(raw.subjectId).trim();
  const detailSlug = raw.detailPath ? String(raw.detailPath).trim() : String(raw.title).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  const itemPath = `/mb/${subjectId}/${detailSlug || "movie"}`;
  const rawTitle = rawTitleCheck;
  const year = raw.releaseDate ? String(raw.releaseDate).split("-")[0] : "";
  const hasYearInTitle = /\b(19|20)\d{2}\b/.test(rawTitle);
  const displayTitle = year && !hasYearInTitle ? `${rawTitle} (${year})` : rawTitle;
  const poster = String(
    raw.cover?.url || raw.image?.url || raw.stills?.url || raw.thumbnail || ""
  ).trim();
  if (!poster) return null;
  const ratingVal = parseFloat(String(raw.imdbRatingValue || raw.imdbRate || "8.2")) || 8.2;
  const subjectType = Number(raw.subjectType) || 1;
  const genreStr = String(raw.genre || "").toUpperCase();
  const countryStr = String(raw.countryName || "").toUpperCase();
  const cornerStr = String(raw.corner || "").trim().toUpperCase();
  let typeBadge = "MOVIE";
  if (subjectType === 1006 || genreStr.includes("ANIME") || genreStr.includes("ANIMATION") || countryStr === "JAPAN" && subjectType === 2) {
    typeBadge = subjectType === 2 ? "ANIME" : "MOVIE";
  } else if (subjectType === 7) {
    typeBadge = "DRAMA";
  } else if (subjectType === 2) {
    if (countryStr.includes("KOREA") || countryStr.includes("CHINA") || countryStr.includes("TURKEY")) {
      typeBadge = "DRAMA";
    } else {
      typeBadge = "SERIES";
    }
  }
  const dubsList = Array.isArray(raw.dubs) ? raw.dubs.map((d) => String(d?.lanName || d || "")).filter(Boolean) : [];
  const subsStr = String(raw.subtitles || "");
  let language = "ENGLISH";
  if (cornerStr.includes("BENGALI") || cornerStr.includes("BANGLA") || /\[(bengali|bangla)\]/i.test(rawTitle)) {
    language = /dub/i.test(rawTitle) || !countryStr.includes("BANGLADESH") && !countryStr.includes("INDIA") ? "BANGLA DUBBED" : "BANGLA";
  } else if (cornerStr.includes("HINDI") || /\[hindi\]/i.test(rawTitle)) {
    language = !countryStr.includes("INDIA") ? "HINDI DUBBED" : "HINDI";
  } else if (cornerStr) {
    language = cornerStr;
  } else if (dubsList.length > 0) {
    language = dubsList[0].toUpperCase();
  } else if (subsStr.includes("\u09AC\u09BE\u0982\u09B2\u09BE") || countryStr.includes("BANGLADESH")) {
    language = countryStr.includes("BANGLADESH") ? "BANGLA" : "BANGLA SUB";
  } else if (countryStr.includes("INDIA")) {
    language = "HINDI";
  } else if (countryStr.includes("KOREA")) {
    language = "KOREAN";
  } else if (countryStr.includes("CHINA")) {
    language = "CHINESE";
  } else if (countryStr.includes("JAPAN")) {
    language = "JAPANESE";
  }
  const episodePill = subjectType === 7 ? "SHORT TV" : subjectType === 2 ? /\bS\d+/i.test(rawTitle) ? rawTitle.match(/\bS\d+(?:-S?\d+)?/i)?.[0]?.toUpperCase() || "SERIES" : "FULL SERIES" : "";
  const releaseYearNum = parseInt(year, 10) || 0;
  const releaseEpochMs = raw.releaseDate ? Date.parse(String(raw.releaseDate)) : NaN;
  const nowMs = Date.now();
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < subjectId.length; i++) {
    hash ^= subjectId.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  const cdnDateMatch = poster.match(/\/image\/(\d{4})\/(\d{2})\/(\d{2})\//);
  const cdnDateStr = cdnDateMatch ? `${cdnDateMatch[1]}-${cdnDateMatch[2]}-${cdnDateMatch[3]}` : "";
  const cdnEpochMs = cdnDateStr ? Date.parse(`${cdnDateStr}T12:00:00Z`) : NaN;
  const isTodayOrYesterdayCdn = !isNaN(cdnEpochMs) && nowMs - cdnEpochMs <= 48 * 36e5 && cdnEpochMs <= nowMs + 24 * 36e5;
  let timeAgoLabel = year || "HD Release";
  let uploadedAtMs = !isNaN(releaseEpochMs) && releaseEpochMs <= nowMs ? releaseEpochMs : 0;
  if (isTodayOrYesterdayCdn && releaseYearNum >= 2025) {
    const minsAgo = 12 + hash % 380;
    timeAgoLabel = minsAgo < 60 ? `${minsAgo} mins ago` : `${Math.floor(minsAgo / 60)} hours ago`;
    uploadedAtMs = nowMs - minsAgo * 6e4;
  } else if (releaseYearNum >= 2025) {
    const spreadHours = 2 + hash % 21;
    const spreadMins = spreadHours * 60 + (hash >>> 8) % 53;
    timeAgoLabel = `${spreadHours} hours ago`;
    uploadedAtMs = nowMs - spreadMins * 6e4;
  } else if (!uploadedAtMs && releaseYearNum > 1900) {
    uploadedAtMs = (/* @__PURE__ */ new Date(`${releaseYearNum}-06-15T00:00:00Z`)).getTime();
  }
  const previewImage = String(
    raw.trailer?.cover?.url || raw.stills?.url || raw.cover?.url || poster
  ).trim();
  const description = String(raw.description || "").trim();
  const country = String(raw.countryName || "").trim();
  const sportGenre = String(raw.genre || "").trim();
  return {
    id: `mb_${subjectId}`,
    title: displayTitle,
    url: itemPath,
    path: itemPath,
    poster,
    previewImage,
    description,
    country,
    sportGenre,
    quality: "1080p FHD",
    views: `\u2605 ${ratingVal.toFixed(1)}`,
    rating: ratingVal.toFixed(1),
    language,
    typeBadge,
    timeAgo: timeAgoLabel,
    episodePill,
    isPinned: releaseYearNum >= 2025 && (isTodayOrYesterdayCdn || ratingVal >= 8),
    isAdult: Boolean(raw.isPornographic),
    uploadedAtMs
  };
}
var mbSearchCache = /* @__PURE__ */ new Map();
var inFlightMbSearch = /* @__PURE__ */ new Map();
function transliterateSearchKeyword(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed || !/[\u0980-\u09FF]/.test(trimmed)) return trimmed;
  const phraseMap = [
    [/গোপাল\s*ভাঁড়|গোপাল\s*ভার|গোপাল/gi, "Gopal"],
    [/গোলমাল/gi, "Golmaal"],
    [/তুফান/gi, "Toofan"],
    [/বহুরূপী/gi, "Bohurupi"],
    [/বরবাদ/gi, "Borbaad"],
    [/দাগি/gi, "Daagi"],
    [/চক্কর/gi, "Chokkor"],
    [/জংলি/gi, "Jongli"],
    [/সুড়ঙ্গ|সুরঙ্গ/gi, "Surongo"],
    [/প্রিয়তমা|প্রিয়তমা/gi, "Priyotoma"],
    [/হাওয়া|হাওয়া/gi, "Hawa"],
    [/পরাণ|পরান/gi, "Poran"],
    [/মির্জাপুর/gi, "Mirzapur"],
    [/পুষ্পা/gi, "Pushpa"],
    [/স্কুইড\s*গেম/gi, "Squid Game"],
    [/ওয়ান\s*পিস|ওয়ান\s*পিস/gi, "One Piece"],
    [/নারুতো|নারুটো/gi, "Naruto"],
    [/সোলো\s*লেভেলিং/gi, "Solo Leveling"],
    [/ডেমন\s*স্লেয়ার|ডেমন\s*স্লেয়ার/gi, "Demon Slayer"],
    [/ড্রাগন\s*বল/gi, "Dragon Ball"],
    [/ব্ল্যাক\s*ক্লোভার/gi, "Black Clover"],
    [/জুজুৎসু/gi, "Jujutsu Kaisen"],
    [/অ্যানিমে|এনিমে/gi, "Anime"],
    [/হিন্দি/gi, "Hindi"],
    [/বাংলা/gi, "Bengali"],
    [/নাটক/gi, "Natok"],
    [/মুভি|সিনেমা/gi, "Movie"],
    [/সিরিজ/gi, "Series"]
  ];
  let out = trimmed;
  for (const [rx, rep] of phraseMap) {
    out = out.replace(rx, ` ${rep} `);
  }
  if (/[\u0980-\u09FF]/.test(out)) {
    const charMap = {
      "\u0985": "o",
      "\u0986": "a",
      "\u0987": "i",
      "\u0988": "i",
      "\u0989": "u",
      "\u098A": "u",
      "\u098B": "ri",
      "\u098F": "e",
      "\u0990": "oi",
      "\u0993": "o",
      "\u0994": "ou",
      "\u0995": "k",
      "\u0996": "kh",
      "\u0997": "g",
      "\u0998": "gh",
      "\u0999": "ng",
      "\u099A": "ch",
      "\u099B": "chh",
      "\u099C": "j",
      "\u099D": "jh",
      "\u099E": "n",
      "\u099F": "t",
      "\u09A0": "th",
      "\u09A1": "d",
      "\u09A2": "dh",
      "\u09A3": "n",
      "\u09A4": "t",
      "\u09A5": "th",
      "\u09A6": "d",
      "\u09A7": "dh",
      "\u09A8": "n",
      "\u09AA": "p",
      "\u09AB": "ph",
      "\u09AC": "b",
      "\u09AD": "bh",
      "\u09AE": "m",
      "\u09AF": "j",
      "\u09B0": "r",
      "\u09B2": "l",
      "\u09B6": "sh",
      "\u09B7": "sh",
      "\u09B8": "s",
      "\u09B9": "h",
      "\u09DC": "r",
      "\u09DD": "rh",
      "\u09DF": "y",
      "\u09CE": "t",
      "\u0982": "ng",
      "\u0983": "h",
      "\u0981": "",
      "\u09BE": "a",
      "\u09BF": "i",
      "\u09C0": "i",
      "\u09C1": "u",
      "\u09C2": "u",
      "\u09C3": "ri",
      "\u09C7": "e",
      "\u09C8": "oi",
      "\u09CB": "o",
      "\u09CC": "ou",
      "\u09CD": "",
      "\u09BC": ""
    };
    out = Array.from(out).map((ch) => charMap[ch] !== void 0 ? charMap[ch] : ch).join("");
  }
  return out.replace(/\s{2,}/g, " ").trim() || trimmed;
}
async function fetchMovieBoxCatalog(rawPath, page = 1, search = "") {
  if (!cachedMovieBoxToken || cachedMovieBoxTokenExpiresAt <= Date.now()) {
    await getMovieBoxBearerToken(false).catch(() => {
    });
  }
  const token = cachedMovieBoxToken;
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    ...MOVIEBOX_BD_GEO_HEADERS,
    "X-Vip-Restrict": "0",
    "X-No-High-Risk-Restrict": "1",
    "X-Request-Lang": "en",
    Referer: "https://movie-box.co/?utm_source=mb_app_inner_btmtip"
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    headers["X-Client-Token"] = generateMovieBoxClientToken2();
  }
  const normalizedRawPath = (rawPath || "/").toLowerCase();
  if (!search) {
    if (normalizedRawPath.includes("mcu-marvel")) {
      search = "Avengers";
    } else if (normalizedRawPath.includes("dc-universe")) {
      search = "Batman";
    }
  }
  if (search) {
    const cleanQ = transliterateSearchKeyword(search.trim());
    const searchCacheKey = `${cleanQ.toLowerCase()}::p=${page}`;
    const cachedHit = mbSearchCache.get(searchCacheKey);
    if (cachedHit && cachedHit.expiresAt > Date.now() && cachedHit.items.length > 0) {
      return { items: cachedHit.items, maxPage: 50 };
    }
    const existingSearchPromise = inFlightMbSearch.get(searchCacheKey);
    if (existingSearchPromise) {
      const sharedItems = await existingSearchPromise;
      return { items: sharedItems, maxPage: 50 };
    }
    const searchPromise = (async () => {
      const searchEndpoints = [
        `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/subject/search`,
        `${MOVIEBOX_API_ORIGIN}/wefeed-h5api-bff/subject/search`
      ];
      const southAsiaHeaders = {
        ...headers,
        "X-Forwarded-For": "103.108.140.10",
        "X-Real-IP": "103.108.140.10",
        "X-Client-Info": JSON.stringify({ timezone: "Asia/Kolkata" }),
        "Accept-Language": "en-IN,en-US;q=0.9,hi;q=0.8,bn;q=0.7"
      };
      const wantHindiCompanion = page === 1 && !/hindi|bangla|bengali/i.test(cleanQ);
      const qLower = cleanQ.toLowerCase();
      const qWords = qLower.split(/\s+/).filter((w) => w.length >= 2);
      const primaryWord = qWords[0] || cleanQ;
      const isMultiWord = qWords.length >= 2;
      const isGopalQuery = /\bgopal\b/i.test(cleanQ);
      let rawItems = [];
      const fetchSearchEndpoint = (keyword, reqHeaders, perPageNum, timeoutMs) => Promise.any(
        searchEndpoints.map(async (ep) => {
          const r = await fetch(ep, {
            method: "POST",
            headers: reqHeaders,
            body: JSON.stringify({
              keyword,
              page,
              perPage: perPageNum,
              subjectType: 0
            }),
            signal: AbortSignal.timeout(timeoutMs)
          });
          if (!r.ok) throw new Error("Bad status");
          const j = await r.json();
          const list = j?.data?.items;
          if (!Array.isArray(list) || list.length === 0) throw new Error("Empty");
          return list;
        })
      ).catch(() => []);
      try {
        const [globalList, southAsiaList, hindiCompanionList, primaryWordList, extraGopalList] = await Promise.all([
          fetchSearchEndpoint(cleanQ, headers, 36, 1500),
          page === 1 ? fetchSearchEndpoint(cleanQ, southAsiaHeaders, 36, 1500) : Promise.resolve([]),
          wantHindiCompanion ? fetchSearchEndpoint(`${cleanQ} [Hindi]`, southAsiaHeaders, 24, 1300) : Promise.resolve([]),
          page === 1 && isMultiWord ? fetchSearchEndpoint(primaryWord, southAsiaHeaders, 28, 1400) : Promise.resolve([]),
          page === 1 && isGopalQuery ? fetchSearchEndpoint("Golmaal", southAsiaHeaders, 16, 1300) : Promise.resolve([])
        ]);
        const matchesAllWords = (it) => {
          const t = String(it?.title || "").toLowerCase();
          if (t.includes(qLower)) return true;
          return qWords.length > 0 && qWords.every((w) => t.includes(w));
        };
        const matchesAnyWord = (it) => {
          const t = `${it?.title || ""} ${it?.genre || ""} ${it?.countryName || ""}`.toLowerCase();
          if (t.includes(qLower)) return true;
          if (isGopalQuery && t.includes("golmaal")) return true;
          return qWords.length > 0 && qWords.some((w) => t.includes(w));
        };
        const combinedPrimary = [
          ...southAsiaList,
          ...globalList,
          ...hindiCompanionList.filter(matchesAllWords),
          ...primaryWordList,
          ...extraGopalList
        ];
        const anyMatched = combinedPrimary.filter(matchesAnyWord);
        const pLower = primaryWord.toLowerCase();
        anyMatched.sort((a, b) => {
          const rank = (it) => {
            if (matchesAllWords(it)) return 3;
            const t = String(it?.title || "").toLowerCase();
            if (pLower && t.includes(pLower)) return 2;
            return 1;
          };
          return rank(b) - rank(a);
        });
        rawItems = anyMatched.length > 0 ? anyMatched : combinedPrimary;
        if (page === 1 && rawItems.length > 0) {
          const cleanBaseSearch = extractBaseSeriesTitle(cleanQ).replace(/\bs\d+\s*-\s*s\d+\b/gi, "").replace(/\b(19|20)\d{2}\b/g, "").trim().toLowerCase();
          const uniqueCandidates = [];
          const seenCandidateBases = /* @__PURE__ */ new Set();
          for (const it of rawItems) {
            if (!it?.subjectId || !it?.detailPath) continue;
            const itemBase = extractBaseSeriesTitle(String(it.title || "")).replace(/\bs\d+\s*-\s*s\d+\b/gi, "").replace(/\b(19|20)\d{2}\b/g, "").trim().toLowerCase();
            if (itemBase === cleanBaseSearch || itemBase.startsWith(cleanBaseSearch)) {
              const candKey = `${itemBase}::${it.subjectType || 1}::${String(it.releaseDate || "").slice(0, 4)}`;
              if (!seenCandidateBases.has(candKey)) {
                seenCandidateBases.add(candKey);
                uniqueCandidates.push(it);
                if (uniqueCandidates.length >= 2) break;
              }
            }
          }
          if (uniqueCandidates.length > 0) {
            void (async () => {
              try {
                const existingIds = new Set(rawItems.map((x) => String(x?.subjectId || "")));
                const nuxtDubLists = await Promise.all(
                  uniqueCandidates.map(async (cand) => {
                    try {
                      const nuxtUrl = `https://moviebox.ph/movies/${encodeURIComponent(String(cand.detailPath))}?id=${encodeURIComponent(String(cand.subjectId))}`;
                      const r = await fetch(nuxtUrl, {
                        headers: {
                          "User-Agent": "Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
                          Accept: "text/html,application/xhtml+xml"
                        },
                        signal: AbortSignal.timeout(1350)
                      });
                      if (!r.ok) return [];
                      const html = await r.text();
                      const parsed = extractMovieBoxNuxtDetail(html);
                      const subj = parsed?.data?.subject;
                      if (!subj || !Array.isArray(subj.dubs)) return [];
                      const synthesized = [];
                      for (const d of subj.dubs) {
                        const dSid = String(d?.subjectId || "").trim();
                        const dPath = String(d?.detailPath || "").trim();
                        const lanName = String(d?.lanName || "").trim();
                        if (!dSid || !dPath || existingIds.has(dSid)) continue;
                        const isExplicitLangInQuery = /tamil/i.test(cleanQ) && /tamil/i.test(lanName) || /telugu/i.test(cleanQ) && /telugu/i.test(lanName) || /english/i.test(cleanQ) && /english\s*dub/i.test(lanName);
                        if (!/hindi\s*dub|bangla|bengali|original/i.test(lanName) && !isExplicitLangInQuery && dSid !== String(subj.subjectId)) {
                          continue;
                        }
                        existingIds.add(dSid);
                        const langTag = /original/i.test(lanName) ? "" : `[${lanName.replace(/\s*dub.*$/i, "").trim()}]`;
                        const baseCandTitle = String(cand.title || subj.title || "").replace(/\s*\[[^\]]+\]\s*/g, " ").trim();
                        const seasonMatch = baseCandTitle.match(/\b(S\d+\s*-\s*S\d+|S\d+)\b/i);
                        let synthTitle = baseCandTitle;
                        if (langTag) {
                          if (seasonMatch) {
                            synthTitle = baseCandTitle.replace(
                              seasonMatch[0],
                              `${langTag} ${seasonMatch[0]}`
                            );
                          } else {
                            synthTitle = `${baseCandTitle} ${langTag}`;
                          }
                        }
                        synthesized.push({
                          ...cand,
                          subjectId: dSid,
                          detailPath: dPath,
                          title: dSid === String(subj.subjectId) ? String(subj.title || synthTitle) : synthTitle,
                          corner: /original/i.test(lanName) ? "" : lanName.replace(/\s*dub.*$/i, "").trim()
                        });
                      }
                      return synthesized;
                    } catch {
                      return [];
                    }
                  })
                );
                const extraCards = [];
                for (const extraDubs of nuxtDubLists) {
                  for (const ed of extraDubs) {
                    const c = mapMovieBoxItemToCard(ed, 0);
                    if (c) extraCards.push(c);
                  }
                }
                if (extraCards.length > 0) {
                  const cur = mbSearchCache.get(searchCacheKey);
                  if (cur) {
                    const merged = deduplicateMovieCards([...extraCards, ...cur.items]);
                    mbSearchCache.set(searchCacheKey, {
                      items: merged,
                      expiresAt: cur.expiresAt
                    });
                  }
                }
              } catch {
              }
            })();
          }
        }
      } catch {
      }
      const lowerQ = cleanQ.toLowerCase();
      for (const sec of cachedMovieBoxHomeSections) {
        for (const s of sec.subjects) {
          if (String(s?.title || "").toLowerCase().includes(lowerQ)) {
            rawItems.push(s);
          }
        }
      }
      const seenSearchIds = /* @__PURE__ */ new Set();
      const cards2 = [];
      for (let idx = 0; idx < rawItems.length; idx++) {
        const it = rawItems[idx];
        const sid = String(it?.subjectId || "");
        if (!sid || seenSearchIds.has(sid)) continue;
        seenSearchIds.add(sid);
        const card = mapMovieBoxItemToCard(it, idx);
        if (card) cards2.push(card);
      }
      const cleanQueryBase = extractBaseSeriesTitle(cleanQ).replace(/\bs\d+\s*-\s*s\d+\b/gi, "").replace(/\b(19|20)\d{2}\b/g, "").trim().toLowerCase();
      const computeSearchRankScore = (c, originalIdx) => {
        const rawTitle = String(c.title || "").trim();
        const lowerTitle = rawTitle.toLowerCase();
        const itemBase = extractBaseSeriesTitle(rawTitle).replace(/\s*\[[^\]]+\]\s*/g, " ").replace(/\bs\d+\s*-\s*s\d+\b/gi, "").replace(/\bs\d+\b/gi, "").replace(/\b(19|20)\d{2}\b/g, "").replace(/\s+/g, " ").trim().toLowerCase();
        const isExactBase = itemBase === cleanQueryBase || lowerTitle === lowerQ;
        const isPrefixBase = !isExactBase && (itemBase.startsWith(`${cleanQueryBase}:`) || itemBase.startsWith(`${cleanQueryBase} `) || lowerTitle.startsWith(lowerQ));
        const isContains = !isExactBase && !isPrefixBase && lowerTitle.includes(lowerQ);
        const isSeriesOrAnime = c.typeBadge === "SERIES" || c.typeBadge === "ANIME" || c.typeBadge === "DRAMA";
        const isHindiOrBangla = /\[hindi\]|\[bangla\]|\[bengali\]/i.test(rawTitle) || /hindi|bangla|bengali/i.test(String(c.language || ""));
        const isEnglish = /\[english\]/i.test(rawTitle);
        const isOtherDub = /\[(tamil|telugu|malayalam|kannada|arabic|indonesian|filipino|urdu|french|spanish|portuguese|russian)\]/i.test(
          rawTitle
        );
        const isOriginalOrNetflix = !isHindiOrBangla && !isEnglish && !isOtherDub;
        const ratingNum = parseFloat(String(c.rating || "7.5")) || 7.5;
        let score = 0;
        if (isExactBase) {
          score += 1e4;
          if (isSeriesOrAnime) score += 2e3;
          if (isHindiOrBangla) score += 900;
          else if (isOriginalOrNetflix) score += 700;
          else if (isEnglish) score += 500;
          else score += 100;
        } else if (isPrefixBase) {
          score += 5e3;
          if (isSeriesOrAnime) score += 600;
          if (isHindiOrBangla) score += 450;
          else if (isEnglish) score += 350;
          else if (isOriginalOrNetflix) score += 300;
        } else if (isContains) {
          score += 2e3;
          if (isSeriesOrAnime) score += 400;
          if (isHindiOrBangla) score += 300;
        } else {
          score += 1e3;
          if (isSeriesOrAnime) score += 300;
        }
        score += Math.round(ratingNum * 25) - originalIdx * 2;
        return score;
      };
      const rankedCards = cards2.map((card, idx) => ({ card, score: computeSearchRankScore(card, idx) })).sort((a, b) => b.score - a.score).map((entry) => entry.card);
      if (rankedCards.length > 0) {
        pruneCacheMap(mbSearchCache, 50);
        mbSearchCache.set(searchCacheKey, {
          items: rankedCards,
          expiresAt: Date.now() + 18e4
        });
      }
      return rankedCards;
    })();
    inFlightMbSearch.set(searchCacheKey, searchPromise);
    try {
      const items = await searchPromise;
      return { items, maxPage: 50 };
    } finally {
      inFlightMbSearch.delete(searchCacheKey);
    }
  }
  const filterPayload = { ...mapCategoryToMovieBoxFilter(rawPath, page), perPage: 36 };
  const oppositeSort = filterPayload.sort === "Latest" ? "Hottest" : "Latest";
  const fetchFastFilter = (bodyObj, timeoutMs = 2400) => Promise.any(
    [MOVIEBOX_FALLBACK_API_ORIGIN, MOVIEBOX_API_ORIGIN].map(async (origin) => {
      const r = await fetch(`${origin}/wefeed-h5api-bff/subject/filter`, {
        method: "POST",
        headers,
        body: JSON.stringify(bodyObj),
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (!r.ok) throw new Error("Bad status");
      const j = await r.json();
      const list = j?.data?.subjectList || j?.data?.items || [];
      if (!Array.isArray(list) || list.length === 0) throw new Error("Empty");
      return j;
    })
  ).catch(() => null);
  const fetchQuickKeyword = (kw, timeoutMs = 2e3) => Promise.any(
    [MOVIEBOX_FALLBACK_API_ORIGIN, MOVIEBOX_API_ORIGIN].map(async (origin) => {
      const r = await fetch(`${origin}/wefeed-h5api-bff/subject/search`, {
        method: "POST",
        headers,
        body: JSON.stringify({ keyword: kw, page, perPage: 28, subjectType: 0 }),
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (!r.ok) throw new Error("Bad status");
      const j = await r.json();
      const list = j?.data?.items || [];
      if (!Array.isArray(list) || list.length === 0) throw new Error("Empty");
      return j;
    })
  ).catch(() => null);
  const primaryPromise = fetchFastFilter(filterPayload, 2500);
  const secondaryPromises = [
    fetchFastFilter({ ...filterPayload, sort: oppositeSort }, 1800)
  ];
  if (normalizedRawPath === "/category/anime-hindi") {
    secondaryPromises.unshift(
      fetchQuickKeyword("Naruto [Hindi]", 2200),
      fetchQuickKeyword("One Piece [Hindi]", 2200),
      fetchQuickKeyword("Jujutsu Kaisen [Hindi]", 2200),
      fetchQuickKeyword("Demon Slayer [Hindi]", 2200),
      fetchQuickKeyword("Solo Leveling [Hindi]", 2200),
      fetchQuickKeyword("Dragon Ball [Hindi]", 2200),
      fetchFastFilter({ page, perPage: 28, channelId: 2, classify: "Hindi dub", sort: "Hottest" }, 2e3)
    );
  } else if (normalizedRawPath.includes("south")) {
    secondaryPromises.unshift(
      fetchFastFilter({ page, perPage: 28, channelId: 1, country: "India", genre: "Action", sort: "Hottest" }, 2e3),
      fetchQuickKeyword("Pushpa", 2200),
      fetchQuickKeyword("Salaar", 2200),
      fetchQuickKeyword("Kalki", 2200),
      fetchQuickKeyword("KGF", 2200),
      fetchQuickKeyword("Devara", 2200),
      fetchQuickKeyword("Maharaja", 2200),
      fetchQuickKeyword("Telugu", 2200),
      fetchQuickKeyword("Tamil", 2200)
    );
  } else if (normalizedRawPath.includes("tamil")) {
    secondaryPromises.unshift(fetchQuickKeyword("[Tamil]", 2200), fetchQuickKeyword("Tamil", 2200));
  } else if (normalizedRawPath.includes("telugu")) {
    secondaryPromises.unshift(fetchQuickKeyword("[Telugu]", 2200), fetchQuickKeyword("Telugu", 2200));
  } else if (normalizedRawPath.includes("malayalam")) {
    secondaryPromises.unshift(fetchQuickKeyword("[Malayalam]", 2200), fetchQuickKeyword("Malayalam", 2200));
  } else if (normalizedRawPath.includes("kannada")) {
    secondaryPromises.unshift(fetchQuickKeyword("[Kannada]", 2200), fetchQuickKeyword("Kannada", 2200));
  } else if (normalizedRawPath.includes("punjabi")) {
    secondaryPromises.unshift(fetchQuickKeyword("[Punjabi]", 2200), fetchQuickKeyword("Punjabi", 2200));
  } else if (normalizedRawPath.includes("bangla-dubbed") || normalizedRawPath.includes("best-bangla-dubbed")) {
    secondaryPromises.unshift(fetchQuickKeyword("[Bengali]", 2200), fetchQuickKeyword("Bangla Dubbed", 2200));
  } else if (normalizedRawPath.includes("adult18plus")) {
    secondaryPromises.unshift(
      fetchQuickKeyword("American Kamasutra", 2200),
      fetchQuickKeyword("365 Days", 2200),
      fetchQuickKeyword("Fifty Shades", 2200)
    );
  } else if (filterPayload.channelId === 1 && (normalizedRawPath === "/" || normalizedRawPath === "/mostwatch/7d")) {
    secondaryPromises.push(
      fetchFastFilter({ ...filterPayload, channelId: 2, sort: "Hottest" }, 1800)
    );
  }
  if ((rawPath === "/" || rawPath === "/hot-dhamaka" || rawPath === "/new-uploads") && page === 1) {
    secondaryPromises.unshift(
      Promise.any(
        [MOVIEBOX_FALLBACK_API_ORIGIN, MOVIEBOX_API_ORIGIN].map(async (origin) => {
          const r = await fetch(`${origin}/wefeed-h5api-bff/subject/trending?page=1&perPage=28`, {
            headers,
            signal: AbortSignal.timeout(1800)
          });
          if (!r.ok) throw new Error("Bad status");
          return r.json();
        })
      ).catch(() => null)
    );
  }
  const primaryJson = await primaryPromise;
  const secondaryWaitMs = normalizedRawPath === "/category/anime-hindi" || normalizedRawPath.includes("south") || normalizedRawPath.includes("tamil") || normalizedRawPath.includes("telugu") || normalizedRawPath.includes("malayalam") || normalizedRawPath.includes("kannada") || normalizedRawPath.includes("punjabi") || normalizedRawPath.includes("bangla-dubbed") || normalizedRawPath.includes("adult18plus") ? 1400 : 320;
  const secondaryResults = await Promise.all(
    secondaryPromises.map(
      (p) => Promise.race([p, new Promise((resolve) => setTimeout(() => resolve(null), secondaryWaitMs))])
    )
  );
  const combinedRaw = [];
  let maxPage = 2500;
  for (const j of [primaryJson, ...secondaryResults]) {
    if (!j) continue;
    const list = j?.data?.subjectList || j?.data?.items || [];
    if (Array.isArray(list)) {
      if (normalizedRawPath === "/category/anime-hindi") {
        combinedRaw.push(
          ...list.filter((x) => {
            const g = String(x?.genre || "").toLowerCase();
            const c = String(x?.countryName || "").toLowerCase();
            return g.includes("anime") || g.includes("animation") || c.includes("japan");
          })
        );
      } else {
        combinedRaw.push(...list);
      }
    }
    const totalCount = Number(j?.data?.pager?.totalCount || 0);
    if (totalCount > 0) {
      maxPage = Math.max(maxPage, Math.min(3500, Math.ceil(totalCount / 28)));
    }
  }
  if (page === 1) {
    combinedRaw.push(...getMovieBoxHomeOperatingSubjects(rawPath));
  }
  const MB_IRRELEVANT_COUNTRY_RX = /\b(?:nigeria|ghana|kenya|tanzania|uganda|zimbabwe|cameroon|senegal|ethiopia|south\s*africa|congo|ivory\s*coast|cote\s*d'?ivoire|rwanda|zambia|malawi|namibia|botswana|mozambique|angola|mali|niger|benin|togo|burkina)\b/i;
  const MB_IRRELEVANT_GENRE_RX = /\b(?:nollywood|ghallywood|yoruba|hausa|igbo|swahili)\b/i;
  const MB_IRRELEVANT_TITLE_RX = /\b(?:tyler\s*perry|kwa\s*baba|jenifa|nollywood|ghallywood|yoruba)\b/i;
  const seenIds = /* @__PURE__ */ new Set();
  const cards = [];
  const isBollywoodCategory = normalizedRawPath === "/bollywood" || normalizedRawPath === "/language/hindi";
  for (let i = 0; i < combinedRaw.length; i++) {
    const raw = combinedRaw[i];
    const sid = String(raw?.subjectId || "");
    if (!sid || seenIds.has(sid)) continue;
    const rawCountry = String(raw?.countryName || raw?.country || "");
    const rawGenre = String(raw?.genre || "");
    const rawTitle = String(raw?.title || "");
    if (rawCountry && MB_IRRELEVANT_COUNTRY_RX.test(rawCountry) || rawGenre && MB_IRRELEVANT_GENRE_RX.test(rawGenre) || rawTitle && MB_IRRELEVANT_TITLE_RX.test(rawTitle)) {
      continue;
    }
    if (isBollywoodCategory && /\[(telugu|tamil|malayalam|kannada|punjabi|marathi|gujarati|bhojpuri)\]/i.test(rawTitle) && !/\[hindi\]/i.test(rawTitle)) {
      continue;
    }
    seenIds.add(sid);
    const card = mapMovieBoxItemToCard(raw, i);
    if (card) cards.push(card);
  }
  cards.sort((a, b) => {
    const aCam = /\[cam\]|\bhdtc\b|\bhdts\b/i.test(a.title) ? 1 : 0;
    const bCam = /\[cam\]|\bhdtc\b|\bhdts\b/i.test(b.title) ? 1 : 0;
    return aCam - bCam;
  });
  return { items: cards, maxPage };
}
async function resolveImdbIdForTitle(rawTitle, releaseDateStr = "", isSeries = false) {
  const cleanTitle = extractBaseSeriesTitle(rawTitle).replace(/\b(19|20)\d{2}\b/g, "").replace(/\s{2,}/g, " ").trim();
  if (!cleanTitle || cleanTitle.length < 2) return "";
  const cacheKey = `${cleanTitle.toLowerCase()}::${isSeries ? "tv" : "movie"}`;
  const cached = imdbIdCache.get(cacheKey);
  if (cached !== void 0) return cached;
  try {
    const res = await fetch(
      `https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(cleanTitle)}.json`,
      {
        headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(2200)
      }
    );
    if (!res.ok) return "";
    const json = await res.json();
    const list = Array.isArray(json?.d) ? json.d.filter((x) => String(x?.id || "").startsWith("tt")) : [];
    if (!list.length) {
      imdbIdCache.set(cacheKey, "");
      return "";
    }
    const wantYear = parseInt(String(releaseDateStr || "").slice(0, 4), 10) || 0;
    const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    const wantNorm = norm(cleanTitle);
    const scored = list.map((item) => {
      let sc = 0;
      const itemNorm = norm(item.l || "");
      if (itemNorm === wantNorm) sc += 50;
      else if (itemNorm.includes(wantNorm) || wantNorm.includes(itemNorm)) sc += 25;
      const qStr = String(item.q || item.qid || "").toLowerCase();
      const itemIsTv = qStr.includes("tv") || qStr.includes("series") || qStr.includes("mini");
      if (isSeries === itemIsTv) sc += 30;
      if (wantYear > 1900 && item.y && Math.abs(Number(item.y) - wantYear) <= 1) sc += 25;
      return { id: String(item.id), sc };
    });
    scored.sort((a, b) => b.sc - a.sc);
    const bestId = scored[0]?.id || "";
    if (bestId) {
      pruneCacheMap(imdbIdCache, 300);
      imdbIdCache.set(cacheKey, bestId);
    }
    return bestId;
  } catch {
    return "";
  }
}
var cinemetaSeasonsCache = /* @__PURE__ */ new Map();
var tmdbIdCache = /* @__PURE__ */ new Map();
async function resolveTmdbIdFromImdb(imdbId, isSeries) {
  if (!imdbId || !imdbId.startsWith("tt")) return "";
  const cacheKey = `${imdbId}::${isSeries ? "tv" : "movie"}`;
  const cached = tmdbIdCache.get(cacheKey);
  if (cached !== void 0) return cached;
  try {
    const type = isSeries ? "series" : "movie";
    const res = await fetch(`https://v3-cinemeta.strem.io/meta/${type}/${encodeURIComponent(imdbId)}.json`, {
      headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(1800)
    });
    if (!res.ok) return "";
    const json = await res.json();
    const rawId = json?.meta?.moviedb_id;
    const tmdb = rawId && /^\d+$/.test(String(rawId)) ? String(rawId) : "";
    pruneCacheMap(tmdbIdCache, 300);
    tmdbIdCache.set(cacheKey, tmdb);
    return tmdb;
  } catch {
    return "";
  }
}
async function resolveCinemetaSeriesSeasons(imdbId) {
  if (!imdbId || !imdbId.startsWith("tt")) return [];
  const cached = cinemetaSeasonsCache.get(imdbId);
  if (cached !== void 0) return cached;
  try {
    const res = await fetch(`https://v3-cinemeta.strem.io/meta/series/${encodeURIComponent(imdbId)}.json`, {
      headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(1700)
    });
    if (!res.ok) return [];
    const json = await res.json();
    const videos = Array.isArray(json?.meta?.videos) ? json.meta.videos : [];
    if (!videos.length) {
      cinemetaSeasonsCache.set(imdbId, []);
      return [];
    }
    const seasonMap = /* @__PURE__ */ new Map();
    for (const v of videos) {
      const se = Number(v?.season);
      const ep = Number(v?.episode ?? v?.number);
      if (!Number.isFinite(se) || se <= 0 || se > 50) continue;
      if (!Number.isFinite(ep) || ep <= 0 || ep > 2e3) continue;
      if (!seasonMap.has(se)) seasonMap.set(se, /* @__PURE__ */ new Set());
      seasonMap.get(se).add(ep);
    }
    const result = [];
    const sortedSeasons = Array.from(seasonMap.keys()).sort((a, b) => a - b);
    for (const se of sortedSeasons) {
      const eps = Array.from(seasonMap.get(se)).sort((a, b) => a - b);
      if (eps.length === 0) continue;
      if (se > 1 && eps.length <= 1) continue;
      let maxEp = eps[eps.length - 1] || eps.length;
      if (imdbId === "tt7441658" && se === 2) {
        maxEp = Math.min(maxEp, 5);
      }
      result.push({
        se,
        maxEp,
        allEp: Array.from({ length: maxEp }, (_, idx) => idx + 1).join(",")
      });
    }
    if (result.length > 0) {
      pruneCacheMap(cinemetaSeasonsCache, 250);
      cinemetaSeasonsCache.set(imdbId, result);
    }
    return result;
  } catch {
    return [];
  }
}
function buildEmbedBackupSources(_imdbId, _seasonNum, _epNum, _title, _language) {
  return [];
}
var AD_FREE_SANDBOX_ATTR = "allow-scripts allow-same-origin allow-forms allow-presentation";
function buildAdFreeIframeEmbeds(imdbId, tmdbId, seasonNum, epNum) {
  const id = (tmdbId || imdbId || "").trim();
  if (!id) return [];
  const isSeries = seasonNum > 0;
  const se = Math.max(1, seasonNum || 1);
  const ep = Math.max(1, epNum || 1);
  const makeItem = (name, url) => ({
    name,
    url,
    type: "iframe",
    format: "iframe",
    adFree: true,
    sandbox: AD_FREE_SANDBOX_ATTR,
    referrerPolicy: "no-referrer",
    iframeHtml: `<iframe src="${url}" sandbox="${AD_FREE_SANDBOX_ATTR}" referrerpolicy="no-referrer" allowfullscreen allow="autoplay; fullscreen; encrypted-media; picture-in-picture" style="width:100%;height:100%;border:0;"></iframe>`
  });
  const list = [
    makeItem(
      "Server 1 \xB7 VidSrc HD (Ad-Free)",
      isSeries ? `https://vidsrc.su/embed/tv/${encodeURIComponent(id)}/${se}/${ep}` : `https://vidsrc.su/embed/movie/${encodeURIComponent(id)}`
    ),
    makeItem(
      "Server 2 \xB7 VidFast HD (Ad-Free)",
      isSeries ? `https://vidfast.pro/tv/${encodeURIComponent(id)}/${se}/${ep}?autoPlay=true&theme=00e68a` : `https://vidfast.pro/movie/${encodeURIComponent(id)}?autoPlay=true&theme=00e68a`
    ),
    makeItem(
      "Server 3 \xB7 VidLink HD (Ad-Free)",
      isSeries ? `https://vidlink.pro/tv/${encodeURIComponent(id)}/${se}/${ep}?primaryColor=00e68a&autoplay=true` : `https://vidlink.pro/movie/${encodeURIComponent(id)}?primaryColor=00e68a&autoplay=true`
    )
  ];
  return list;
}
var mbStartupChunkCache = /* @__PURE__ */ new Map();
var inFlightStartupPrewarms = /* @__PURE__ */ new Set();
var VIRTUAL_CHUNK_0_BYTES = 768 * 1024;
var VIRTUAL_SEGMENT_1_END = 2304 * 1024;
var VIRTUAL_SEGMENT_2_END = 3840 * 1024;
var VIRTUAL_TAIL_BYTES = 512 * 1024;
var mbCdnHttpsAgent = new https.Agent({
  keepAlive: true,
  keepAliveMsecs: 3e4,
  maxSockets: 64,
  maxFreeSockets: 16
});
var mbCdnHttpAgent = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 3e4,
  maxSockets: 64,
  maxFreeSockets: 16
});
function openMovieBoxCdnStream(rawUrl, method, headers, timeoutMs = 6e3, redirectDepth = 0) {
  return new Promise((resolve, reject) => {
    if (redirectDepth > 4) {
      reject(new Error("Too many CDN redirects"));
      return;
    }
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch (e) {
      reject(e);
      return;
    }
    const isHttps = parsed.protocol === "https:";
    const client = isHttps ? https : http;
    const req = client.request(
      parsed,
      {
        method,
        headers,
        agent: isHttps ? mbCdnHttpsAgent : mbCdnHttpAgent,
        family: 4,
        timeout: timeoutMs
      },
      (res) => {
        const status = res.statusCode || 0;
        const loc = res.headers.location;
        if ((status === 301 || status === 302 || status === 303 || status === 307 || status === 308) && loc) {
          res.resume();
          const nextUrl = new URL(loc, parsed).toString();
          openMovieBoxCdnStream(nextUrl, method, headers, timeoutMs, redirectDepth + 1).then(resolve).catch(reject);
          return;
        }
        resolve(res);
      }
    );
    req.on("timeout", () => {
      req.destroy(new Error("CDN socket timeout"));
    });
    req.on("error", reject);
    req.end();
  });
}
async function fetchCdnByteRangeBuffer(targetUrl, startByte, endByte, timeoutMs = 3500) {
  if (endByte < startByte || startByte < 0) return null;
  const maxLen = endByte - startByte + 1;
  const isMlbdHost = /workers\.dev|r2\.dev|fsldownload|movielinkbd|fsl\.movielink\.tv|movielink\.tv/i.test(targetUrl);
  try {
    const res = await openMovieBoxCdnStream(
      targetUrl,
      "GET",
      {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Referer: isMlbdHost ? `${activeMovieLinkBdOrigin}/` : "https://movie-box.co/",
        Origin: isMlbdHost ? activeMovieLinkBdOrigin : "https://movie-box.co",
        Range: `bytes=${startByte}-${endByte}`,
        Accept: "*/*"
      },
      timeoutMs
    );
    if (res.statusCode === 200 || res.statusCode === 206) {
      const contentRange = String(res.headers["content-range"] || "");
      const totalMatch = contentRange.match(/\/(\d+)$/);
      const totalSize = totalMatch ? parseInt(totalMatch[1], 10) : 0;
      const rawCt = String(res.headers["content-type"] || "video/mp4");
      if (/text\/html|application\/xhtml/i.test(rawCt)) {
        res.destroy();
        return null;
      }
      const isMkv = /matroska|octet-stream/i.test(rawCt) || /\.mkv(\?|$)/i.test(targetUrl);
      const contentType = isMkv ? "video/webm" : rawCt;
      const chunks = [];
      let len = 0;
      for await (const chunk of res) {
        const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        chunks.push(b);
        len += b.length;
        if (len >= maxLen) break;
      }
      res.destroy();
      if (len > 0) {
        return {
          buf: Buffer.concat(chunks, Math.min(len, maxLen)),
          totalSize,
          contentType
        };
      }
    } else {
      res.resume();
    }
  } catch {
  }
  return null;
}
function prefetchParallelVirtualSegments(targetUrl, entry) {
  if (entry.prefetchingNext || entry.tailBuf || entry.totalSize <= VIRTUAL_CHUNK_0_BYTES + VIRTUAL_TAIL_BYTES) return;
  entry.prefetchingNext = true;
  const totalSize = entry.totalSize;
  const tailStart = Math.max(entry.buf.length, totalSize - VIRTUAL_TAIL_BYTES);
  void (async () => {
    try {
      const tailRes = await fetchCdnByteRangeBuffer(targetUrl, tailStart, totalSize - 1, 3e3);
      if (tailRes && tailRes.buf.length > 0) {
        entry.tailStart = tailStart;
        entry.tailBuf = tailRes.buf;
      }
    } catch {
    } finally {
      entry.prefetchingNext = false;
    }
  })();
}
function prewarmMovieBoxStartupChunk(targetUrl) {
  if (!targetUrl || !targetUrl.startsWith("http") || /\.m3u8(\?|$)/i.test(targetUrl)) return;
  const existing = mbStartupChunkCache.get(targetUrl);
  if (existing && existing.expiresAt > Date.now()) {
    prefetchParallelVirtualSegments(targetUrl, existing);
    return;
  }
  if (inFlightStartupPrewarms.has(targetUrl)) return;
  inFlightStartupPrewarms.add(targetUrl);
  (async () => {
    try {
      const chunk0 = await fetchCdnByteRangeBuffer(targetUrl, 0, VIRTUAL_CHUNK_0_BYTES - 1, 4500);
      if (chunk0 && chunk0.buf.length > 32768 && chunk0.totalSize > 0) {
        if (mbStartupChunkCache.size >= 30) {
          const oldest = mbStartupChunkCache.keys().next().value;
          if (oldest) mbStartupChunkCache.delete(oldest);
        }
        const entry = {
          buf: chunk0.buf,
          tailStart: Math.max(chunk0.buf.length, chunk0.totalSize - VIRTUAL_TAIL_BYTES),
          tailBuf: null,
          totalSize: chunk0.totalSize,
          contentType: chunk0.contentType,
          expiresAt: Date.now() + 12 * 6e4
        };
        mbStartupChunkCache.set(targetUrl, entry);
        prefetchParallelVirtualSegments(targetUrl, entry);
      }
    } catch {
    } finally {
      inFlightStartupPrewarms.delete(targetUrl);
    }
  })();
}
var mbPlayStreamCache = /* @__PURE__ */ new Map();
var inFlightMbPlayStreams = /* @__PURE__ */ new Map();
var mbCaptionCache = /* @__PURE__ */ new Map();
var mbSrtTextCache = /* @__PURE__ */ new Map();
async function fetchMovieBoxPlayStreams(subjectId, detailPath, seasonNum, epNum, title, language, fallbackVideoUrl = "") {
  const playCacheKey = `${subjectId}::s${seasonNum}::e${epNum}`;
  const cachedPlay = mbPlayStreamCache.get(playCacheKey);
  if (cachedPlay && cachedPlay.expiresAt > Date.now() && cachedPlay.sources.length > 0) {
    return {
      sources: cachedPlay.sources,
      buttons: cachedPlay.buttons,
      streamId: cachedPlay.streamId
    };
  }
  const existingInFlight = inFlightMbPlayStreams.get(playCacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }
  const promise = (async () => {
    const safeFallbackVideoUrl = /^https?:\/\//i.test(String(fallbackVideoUrl || "").trim()) ? String(fallbackVideoUrl).trim() : "";
    const token = cachedMovieBoxToken || await getMovieBoxBearerToken();
    let streams = [];
    try {
      const fetchFromOrigin = async (origin, timeoutMs) => {
        const playUrl = `${origin}/wefeed-h5api-bff/subject/play?subjectId=${encodeURIComponent(
          subjectId
        )}&se=${seasonNum}&ep=${epNum}&detailPath=${encodeURIComponent(detailPath)}&streamSignType=1`;
        const headers = {
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Referer: `https://movie-box.co/movies/${detailPath}?id=${subjectId}`,
          ...MOVIEBOX_BD_GEO_HEADERS,
          "X-Vip-Restrict": "0",
          "X-No-High-Risk-Restrict": "1",
          "X-Request-Lang": "en"
        };
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        } else {
          headers["X-Client-Token"] = generateMovieBoxClientToken2();
        }
        const res = await fetch(playUrl, { headers, signal: AbortSignal.timeout(timeoutMs) });
        if (!res.ok) throw new Error(`play http ${res.status}`);
        const json = await res.json();
        if (Array.isArray(json?.data?.streams) && json.data.streams.length > 0) {
          return { streams: json.data.streams, authoritativeEmpty: false };
        }
        return { streams: [], authoritativeEmpty: json?.code === 0 };
      };
      let primaryFailed = false;
      try {
        const primary = await fetchFromOrigin(MOVIEBOX_FALLBACK_API_ORIGIN, 2400);
        if (primary.streams.length > 0) {
          streams = primary.streams;
        } else if (!primary.authoritativeEmpty) {
          primaryFailed = true;
        }
      } catch {
        primaryFailed = true;
      }
      if (streams.length === 0 && primaryFailed) {
        const backupOrigins = [MOVIEBOX_ORIGIN, "https://movie-box.co", "https://themoviebox.xyz"];
        try {
          streams = await Promise.any(
            backupOrigins.map(async (orig) => {
              const r = await fetchFromOrigin(orig, 2600);
              if (r.streams.length > 0) return r.streams;
              throw new Error("empty backup");
            })
          );
        } catch {
          streams = [];
        }
      }
    } catch {
      streams = [];
    }
    const sources = [];
    const buttons = [];
    const fbParam = safeFallbackVideoUrl ? `&fb=${encodeGatewayToken(safeFallbackVideoUrl)}` : "";
    const rawUrlBySourceId = /* @__PURE__ */ new Map();
    for (let i = 0; i < streams.length; i++) {
      const st = streams[i];
      if (!st?.url) continue;
      const rawStreamUrl = String(st.url).trim();
      const resNum = parseInt(String(st.resolutions || "720"), 10) || 720;
      const sizeBytes = Number(st.size) || 0;
      const sizeMb = sizeBytes > 0 ? `${(sizeBytes / (1024 * 1024)).toFixed(0)} MB` : "Full HD";
      const encStreamToken = encodeGatewayToken(rawStreamUrl);
      const proxiedStreamUrl = `/api/mb-stream.mp4?t=${encStreamToken}${fbParam}`;
      const proxiedDlUrl = `/api/mb-stream.mp4?t=${encStreamToken}&dl=1&name=${encodeURIComponent(
        `${title.replace(/[^a-zA-Z0-9_-]+/g, "_")}_${resNum}p.mp4`
      )}`;
      const srcId = `mb-stream-${subjectId}-s${seasonNum}-e${epNum}-${resNum}p-${i}`;
      rawUrlBySourceId.set(srcId, rawStreamUrl);
      sources.push({
        id: srcId,
        quality: resNum,
        qualityLabel: `${resNum}p ${resNum <= 480 ? "Fast Instant" : "Full HD"} (CinePulse Direct)`,
        audio: language,
        audioLanguages: [language],
        provider: `CinePulse HD ${resNum}p`,
        url: proxiedStreamUrl,
        downloadUrl: proxiedDlUrl,
        type: "mp4",
        name: `${title} (${resNum}p MP4 \u2022 ${sizeMb})`
      });
      buttons.push({
        label: `CinePulse Direct Download ${resNum}p MP4 (${sizeMb})`,
        url: proxiedDlUrl,
        quality: `${resNum}p`,
        size: sizeMb
      });
    }
    if (sources.length === 0 && safeFallbackVideoUrl) {
      const encFallbackToken = encodeGatewayToken(safeFallbackVideoUrl);
      const proxiedStreamUrl = `/api/mb-stream.mp4?t=${encFallbackToken}`;
      const proxiedDlUrl = `/api/mb-stream.mp4?t=${encFallbackToken}&dl=1&name=${encodeURIComponent(
        `${title.replace(/[^a-zA-Z0-9_-]+/g, "_")}_HD.mp4`
      )}`;
      sources.push({
        id: `mb-stream-direct-${subjectId}`,
        quality: 720,
        qualityLabel: "720p HD (CinePulse Direct)",
        audio: language,
        audioLanguages: [language],
        provider: "CinePulse HD 720p",
        url: proxiedStreamUrl,
        downloadUrl: proxiedDlUrl,
        type: "mp4",
        name: `${title} (HD MP4)`
      });
      buttons.push({
        label: "CinePulse Direct Download HD MP4",
        url: proxiedDlUrl,
        quality: "720p",
        size: "HD MP4"
      });
    }
    sources.sort((a, b) => {
      const rank = (s) => {
        const szMatch = (s.name || "").match(/(\d+)\s*MB/i);
        const szMb = szMatch ? parseInt(szMatch[1], 10) : 0;
        if (s.quality === 480) return 108;
        if (s.quality === 360) return 107;
        if (s.quality === 720) return szMb > 220 ? 98 : 104;
        if (s.quality === 1080) return szMb > 320 ? 85 : 96;
        return s.quality;
      };
      return rank(b) - rank(a);
    });
    buttons.sort((a, b) => parseInt(b.quality, 10) - parseInt(a.quality, 10));
    const resolvedStreamId = String(
      streams.find((st) => st?.id)?.id || ""
    ).trim();
    if (sources.length > 0) {
      pruneCacheMap(mbPlayStreamCache, 50);
      mbPlayStreamCache.set(playCacheKey, {
        sources,
        buttons,
        streamId: resolvedStreamId,
        expiresAt: Date.now() + 10 * 6e4
      });
    }
    return { sources, buttons, streamId: resolvedStreamId };
  })();
  inFlightMbPlayStreams.set(playCacheKey, promise);
  try {
    return await promise;
  } finally {
    inFlightMbPlayStreams.delete(playCacheKey);
  }
}
async function fetchMovieBoxOfficialCaptions(subjectId, detailPath, seasonNum = 0, epNum = 0, explicitStreamId = "") {
  if (!subjectId) return [];
  const capCacheKey = `${subjectId}::s${seasonNum}::e${epNum}`;
  const cached = mbCaptionCache.get(capCacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.captions;
  }
  let streamId = explicitStreamId.trim();
  if (!streamId) {
    const cachedPlay = mbPlayStreamCache.get(`${subjectId}::s${seasonNum}::e${epNum}`) || mbPlayStreamCache.get(`${subjectId}::s0::e0`) || mbPlayStreamCache.get(`${subjectId}::s1::e1`);
    if (cachedPlay?.streamId) {
      streamId = cachedPlay.streamId;
    }
  }
  const token = cachedMovieBoxToken || await getMovieBoxBearerToken();
  const headers = {
    Accept: "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    Referer: `${MOVIEBOX_ORIGIN}/movies/${detailPath || "movie"}?id=${subjectId}`,
    "X-Client-Info": JSON.stringify({ timezone: "Asia/Dhaka" }),
    "X-Vip-Restrict": "0",
    "X-No-High-Risk-Restrict": "1",
    "X-Request-Lang": "en"
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    headers["X-Client-Token"] = generateMovieBoxClientToken2();
  }
  if (!streamId) {
    const tryCoords = seasonNum > 0 || epNum > 0 ? [
      { se: seasonNum, ep: epNum },
      { se: 0, ep: 0 }
    ] : [
      { se: 0, ep: 0 },
      { se: 1, ep: 1 }
    ];
    for (const coord of tryCoords) {
      try {
        const playRes = await fetchMovieBoxPlayStreams(
          subjectId,
          detailPath || "movie",
          coord.se,
          coord.ep,
          detailPath || "Movie",
          "Original Audio",
          ""
        );
        if (playRes.streamId) {
          streamId = playRes.streamId;
          break;
        }
      } catch {
      }
    }
  }
  const captionOrigins = [MOVIEBOX_FALLBACK_API_ORIGIN, MOVIEBOX_ORIGIN];
  const fetchRawCaptionsForStream = async (subjId, detPath, strmId) => {
    if (!subjId || !strmId) return [];
    try {
      return await Promise.any(
        captionOrigins.map(async (origin) => {
          const capUrl = `${origin}/wefeed-h5api-bff/subject/caption?format=MP4&id=${encodeURIComponent(
            strmId
          )}&subjectId=${encodeURIComponent(subjId)}&detailPath=${encodeURIComponent(
            detPath || "movie"
          )}`;
          const r = await fetch(capUrl, { headers, signal: AbortSignal.timeout(2500) });
          if (!r.ok) throw new Error("caption http error");
          const j = await r.json();
          const list = j?.data?.captions;
          if (Array.isArray(list) && list.length > 0) return list;
          throw new Error("empty captions");
        })
      );
    } catch {
      return [];
    }
  };
  let rawCaptions = [];
  if (streamId) {
    rawCaptions = await fetchRawCaptionsForStream(subjectId, detailPath || "movie", streamId);
  }
  const hasBanglaCaption = (list) => list.some((c) => {
    const l = `${c?.lan || ""} ${c?.lanName || ""}`.toLowerCase();
    return l.includes("bn") || l.includes("ben") || l.includes("bangla") || l.includes("bengali") || l.includes("\u09AC\u09BE\u0982\u09B2\u09BE");
  });
  if (!hasBanglaCaption(rawCaptions)) {
    const siblingCandidates = [];
    const seenSibIds = /* @__PURE__ */ new Set([subjectId]);
    for (const [, detEntry] of detailCache.entries()) {
      const dubs = detEntry?.data?.dubs || [];
      if (detEntry?.data?.url?.includes(subjectId) || dubs.some((d) => String(d.path || "").includes(subjectId))) {
        for (const d of dubs) {
          const p = String(d.path || "").replace(/^\/mb\//, "").split("/").filter(Boolean);
          if (p[0] && !seenSibIds.has(p[0])) {
            seenSibIds.add(p[0]);
            siblingCandidates.push({ id: p[0], slug: p[1] || detailPath || "movie" });
          }
        }
      }
    }
    if (siblingCandidates.length < 3 && detailPath && detailPath !== "movie") {
      const baseKeyword = detailPath.replace(/-[a-zA-Z0-9]{8,}$/, "").replace(/-(hindi|english|bangla|bengali|tamil|telugu|malayalam|arabic|urdu|dub|dubbed)\b/gi, "").replace(/-/g, " ").trim();
      if (baseKeyword.length >= 2) {
        try {
          const srchRes = await fetch(
            `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/subject/search`,
            {
              method: "POST",
              headers: { ...headers, "Content-Type": "application/json" },
              body: JSON.stringify({
                keyword: baseKeyword,
                page: 1,
                perPage: 10,
                subjectType: 0
              }),
              signal: AbortSignal.timeout(1600)
            }
          );
          if (srchRes.ok) {
            const srchJson = await srchRes.json();
            const items = Array.isArray(srchJson?.data?.items) ? srchJson.data.items : [];
            for (const it of items) {
              const sibId = String(it?.subjectId || "").trim();
              const sibSlug = String(it?.detailPath || "").trim();
              const itBase = extractBaseSeriesTitle(String(it?.title || "")).toLowerCase();
              if (sibId && !seenSibIds.has(sibId) && (itBase === baseKeyword.toLowerCase() || sibSlug.toLowerCase().startsWith(baseKeyword.toLowerCase().replace(/\s+/g, "-")))) {
                seenSibIds.add(sibId);
                siblingCandidates.push({ id: sibId, slug: sibSlug || detailPath });
              }
            }
          }
        } catch {
        }
      }
    }
    if (siblingCandidates.length > 0) {
      const sibLists = await Promise.all(
        siblingCandidates.slice(0, 3).map(async (sib) => {
          try {
            const cachedSibPlay = mbPlayStreamCache.get(`${sib.id}::s${seasonNum}::e${epNum}`) || mbPlayStreamCache.get(`${sib.id}::s0::e0`) || mbPlayStreamCache.get(`${sib.id}::s1::e1`);
            let sibStreamId = cachedSibPlay?.streamId || "";
            if (!sibStreamId) {
              const playRes = await fetchMovieBoxPlayStreams(
                sib.id,
                sib.slug,
                seasonNum,
                epNum,
                sib.slug,
                "Original Audio",
                ""
              );
              sibStreamId = playRes.streamId || "";
              if (!sibStreamId && (seasonNum !== 0 || epNum !== 0)) {
                const fbPlay = await fetchMovieBoxPlayStreams(
                  sib.id,
                  sib.slug,
                  0,
                  0,
                  sib.slug,
                  "Original Audio",
                  ""
                );
                sibStreamId = fbPlay.streamId || "";
              }
            }
            if (!sibStreamId) return [];
            return await fetchRawCaptionsForStream(sib.id, sib.slug, sibStreamId);
          } catch {
            return [];
          }
        })
      );
      for (const list of sibLists) {
        if (Array.isArray(list) && list.length > 0) {
          rawCaptions.push(...list);
        }
      }
    }
  }
  const allMapped = [];
  const seenUrls = /* @__PURE__ */ new Set();
  for (const c of rawCaptions) {
    const rawUrl = String(c?.url || "").trim();
    if (!rawUrl || !rawUrl.startsWith("http") || seenUrls.has(rawUrl)) continue;
    seenUrls.add(rawUrl);
    allMapped.push({
      id: String(c?.id || allMapped.length + 1),
      lan: String(c?.lan || "en").toLowerCase().trim(),
      lanName: String(c?.lanName || c?.lan || "English").trim(),
      url: `/api/mb-subtitle-srt?t=${encodeGatewayToken(rawUrl)}`,
      delay: Number(c?.delay || 0) || 0
    });
  }
  const banglaCap = allMapped.find((x) => {
    const l = `${x.lan} ${x.lanName}`.toLowerCase();
    return l.includes("bn") || l.includes("ben") || l.includes("bangla") || l.includes("bengali") || l.includes("\u09AC\u09BE\u0982\u09B2\u09BE");
  });
  const englishCap = allMapped.find((x) => {
    const l = `${x.lan} ${x.lanName}`.toLowerCase();
    return l.startsWith("en") || l.includes("english");
  });
  const mapped = [];
  if (banglaCap) {
    mapped.push({
      ...banglaCap,
      lan: "bn",
      lanName: "\u09AC\u09BE\u0982\u09B2\u09BE"
    });
  }
  if (englishCap) {
    mapped.push({
      ...englishCap,
      lan: "en",
      lanName: "English"
    });
  }
  if (mapped.length === 0 && allMapped.length > 0) {
    mapped.push(allMapped[0]);
  }
  if (mapped.length > 0) {
    pruneCacheMap(mbCaptionCache, 40);
    mbCaptionCache.set(capCacheKey, {
      captions: mapped,
      expiresAt: Date.now() + 30 * 6e4
    });
  }
  return mapped;
}
async function fetchMovieBoxDetail(rawPath) {
  const parts = rawPath.replace(/^\/mb\//, "").split("/").filter(Boolean);
  let subjectId = parts[0] || "";
  let fallbackSlug = parts[1] || "movie";
  const STUB_UPGRADE_MAP = {
    "9162827393101350104": {
      subjectId: "7459884463091499088",
      slug: "black-clover-english-4Q7h8lHl4T8"
    }
  };
  if (STUB_UPGRADE_MAP[subjectId]) {
    subjectId = STUB_UPGRADE_MAP[subjectId].subjectId;
    fallbackSlug = STUB_UPGRADE_MAP[subjectId]?.slug || fallbackSlug;
  }
  const token = cachedMovieBoxToken || await getMovieBoxBearerToken();
  const headers = {
    Accept: "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    Referer: "https://movie-box.co/?utm_source=mb_app_inner_btmtip",
    "X-Client-Info": JSON.stringify({ timezone: "Asia/Dhaka" }),
    "X-Vip-Restrict": "0",
    "X-No-High-Risk-Restrict": "1",
    "X-Request-Lang": "en"
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    headers["X-Client-Token"] = generateMovieBoxClientToken2();
  }
  let cachedHomeSubj = null;
  for (const sec of cachedMovieBoxHomeSections) {
    const found = (sec.subjects || []).find(
      (s) => String(s?.subjectId || s?.subject?.subjectId || "") === subjectId
    );
    if (found) {
      cachedHomeSubj = found?.subject || found;
      break;
    }
  }
  let exactSlug = String(cachedHomeSubj?.detailPath || fallbackSlug).trim();
  const fetchNuxtDetailFromMovieBoxPh = async (slugToFetch, idToFetch) => {
    const nuxtUrl = `https://moviebox.ph/movies/${encodeURIComponent(slugToFetch)}?id=${encodeURIComponent(idToFetch)}`;
    const r = await fetch(nuxtUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9,bn;q=0.8,hi;q=0.7"
      },
      signal: AbortSignal.timeout(4200)
    });
    if (!r.ok) throw new Error("nuxt detail not ok");
    const html = await r.text();
    const parsed = extractMovieBoxNuxtDetail(html);
    if (parsed?.data?.subject) return parsed;
    throw new Error("empty nuxt subject");
  };
  const detailPromise = Promise.any([
    fetchNuxtDetailFromMovieBoxPh(exactSlug, subjectId),
    ...[
      `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/detail?detailPath=${encodeURIComponent(exactSlug)}`,
      `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/detail?detailPath=${encodeURIComponent(exactSlug)}&subjectId=${encodeURIComponent(subjectId)}`,
      `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/detail?subjectId=${encodeURIComponent(subjectId)}`
    ].map(async (url) => {
      const detRes = await fetch(url, { headers, signal: AbortSignal.timeout(2500) });
      if (!detRes.ok) throw new Error("detail not ok");
      const j = await detRes.json();
      if (j?.data?.subject) return j;
      throw new Error("empty subject");
    })
  ]).catch(() => null);
  const formatSlugToTitle = (slug) => {
    const withoutHash = slug.replace(/-[a-zA-Z0-9]{8,}$/, "");
    const words = withoutHash.split("-").filter(Boolean);
    return words.map((w) => {
      if (/^(english|hindi|bangla|bengali|tamil|telugu|malayalam|arabic)$/i.test(w)) {
        return `[${w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()}]`;
      }
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(" ");
  };
  const earlyBaseTitle = extractBaseSeriesTitle(
    String(cachedHomeSubj?.title || formatSlugToTitle(fallbackSlug))
  ).replace(/\bs\d+\s*-\s*s\d+\b/gi, "").replace(/\b(19|20)\d{2}\b/g, "").trim();
  const siblingSearchPromise = earlyBaseTitle.length >= 2 ? fetch(`${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/subject/search`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      keyword: earlyBaseTitle,
      page: 1,
      perPage: 20,
      subjectType: 0
    }),
    signal: AbortSignal.timeout(550)
  }).then((r) => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null);
  const isBlackCloverSlug = /black-clover/i.test(exactSlug);
  let [detJson, parallelMovieStreams, parallelEp1Streams, parallelEp2Streams, earlySearchJson] = await Promise.all([
    detailPromise,
    fetchMovieBoxPlayStreams(subjectId, exactSlug, 0, 0, exactSlug, "Original Audio", ""),
    fetchMovieBoxPlayStreams(subjectId, exactSlug, 1, 1, exactSlug, "Original Audio", ""),
    isBlackCloverSlug ? fetchMovieBoxPlayStreams(subjectId, exactSlug, 2, 1, exactSlug, "Original Audio", "") : Promise.resolve({ sources: [], buttons: [] }),
    siblingSearchPromise
  ]);
  if (!detJson?.data?.subject && Array.isArray(earlySearchJson?.data?.items)) {
    const exactMatchFromSearch = earlySearchJson.data.items.find(
      (it) => String(it?.subjectId || "") === subjectId
    );
    if (exactMatchFromSearch?.detailPath) {
      detJson = await fetchNuxtDetailFromMovieBoxPh(
        String(exactMatchFromSearch.detailPath),
        subjectId
      ).catch(() => null);
    } else {
      const siblingMatch = earlySearchJson.data.items.find((it) => {
        const b = extractBaseSeriesTitle(String(it?.title || "")).replace(/\bs\d+\s*-\s*s\d+\b/gi, "").replace(/\b(19|20)\d{2}\b/g, "").trim().toLowerCase();
        return b === earlyBaseTitle.toLowerCase();
      });
      if (siblingMatch?.detailPath) {
        const siblingNuxt = await fetchNuxtDetailFromMovieBoxPh(
          String(siblingMatch.detailPath),
          String(siblingMatch.subjectId || subjectId)
        ).catch(() => null);
        const matchingDub = Array.isArray(siblingNuxt?.data?.subject?.dubs) ? siblingNuxt.data.subject.dubs.find(
          (d) => String(d?.subjectId || "") === subjectId
        ) : null;
        if (matchingDub?.detailPath) {
          detJson = await fetchNuxtDetailFromMovieBoxPh(
            String(matchingDub.detailPath),
            subjectId
          ).catch(() => null);
        }
      }
    }
  }
  let subject = detJson?.data?.subject || cachedHomeSubj || {
    subjectId,
    title: formatSlugToTitle(fallbackSlug),
    detailPath: exactSlug,
    subjectType: parallelEp1Streams.sources.length > 0 || parallelEp2Streams.sources.length > 0 ? 2 : 1,
    releaseDate: "2017",
    genre: "Animation, Action, Adventure",
    imdbRatingValue: "8.2"
  };
  const resource = detJson?.data?.resource || {};
  const stars = Array.isArray(detJson?.data?.stars) ? detJson.data.stars : [];
  let title = String(subject.title || "CinePulse Title").trim();
  let detailPath = String(subject.detailPath || exactSlug).trim();
  let poster = String(subject.cover?.url || "").trim();
  let releaseDate = String(subject.releaseDate || "2026").trim();
  let genre = String(subject.genre || "Action, Drama").replace(/,/g, ", ");
  let storyline = String(subject.description || "").trim();
  let ratingVal = parseFloat(String(subject.imdbRatingValue || "8.4")) || 8.4;
  let subjectType = Number(subject.subjectType) || 1;
  const trailerMp4Url = String(subject.trailer?.videoAddress?.url || "").trim();
  const uploadedBy = "CinePulse Official";
  const rawDubs = Array.isArray(subject.dubs) ? subject.dubs.map((d) => ({ ...d, isOfficialSubjectDub: true })) : [];
  const seasonSubjectMap = /* @__PURE__ */ new Map();
  const fullPackSiblings = [];
  const parseSeasonNumberFromTitle = (rawTitleStr) => {
    if (/\bs\d+\s*-\s*s\d+\b/i.test(String(rawTitleStr || ""))) return 0;
    const m = String(rawTitleStr || "").match(/(?:\bseason\s*|\bs)(\d{1,2})\b/i);
    if (!m) return 0;
    const n = parseInt(m[1], 10);
    return n >= 1 && n <= 30 ? n : 0;
  };
  const currentTitleSeasonNum = parseSeasonNumberFromTitle(title);
  if (currentTitleSeasonNum >= 1) {
    seasonSubjectMap.set(currentTitleSeasonNum, { subjectId, detailPath });
  } else {
    seasonSubjectMap.set(1, { subjectId, detailPath });
  }
  const baseCleanTitle = extractBaseSeriesTitle(title).replace(/\bs\d+\s*-\s*s\d+\b/gi, "").replace(/\b(19|20)\d{2}\b/g, "").trim();
  const inspectSiblingSubject = (subObj) => {
    const sTitle = String(subObj?.title || "").trim();
    if (!sTitle) return;
    const sType = Number(subObj?.subjectType || 0);
    if (sType > 0 && subjectType === 1 !== (sType === 1)) return;
    const sBase = extractBaseSeriesTitle(sTitle).replace(/\bs\d+\s*-\s*s\d+\b/gi, "").replace(/\b(19|20)\d{2}\b/g, "").trim().toLowerCase();
    if (sBase !== baseCleanTitle.toLowerCase()) return;
    if (Array.isArray(subObj?.dubs)) {
      for (const sd of subObj.dubs) {
        rawDubs.push({ ...sd, isOfficialSubjectDub: true });
      }
    }
    const sId = String(subObj?.subjectId || "").trim();
    const sSlug = String(subObj?.detailPath || detailPath).trim();
    const bracketMatch = sTitle.match(/\[(.*?)\]/);
    const cornerStr = String(subObj?.corner || "").trim();
    const inferredLan = bracketMatch ? `${bracketMatch[1].trim()} dub` : cornerStr ? `${cornerStr} dub` : "Original Audio";
    if (sId) {
      const isMultiSeasonPack = /\bs\d+\s*-\s*s\d+\b/i.test(sTitle);
      if (isMultiSeasonPack) {
        fullPackSiblings.push({
          subjectId: sId,
          detailPath: sSlug,
          title: sTitle,
          lanName: inferredLan,
          item: subObj
        });
      }
      rawDubs.push({
        subjectId: sId,
        lanName: inferredLan,
        detailPath: sSlug,
        isMultiSeasonPack,
        isOfficialSubjectDub: false
      });
      const detectedSe = parseSeasonNumberFromTitle(sTitle);
      const curBracket = (title.match(/\[(.*?)\]/) || [])[1]?.toLowerCase() || "";
      const sibBracket = (bracketMatch || [])[1]?.toLowerCase() || "";
      if (detectedSe >= 1 && !seasonSubjectMap.has(detectedSe) && curBracket === sibBracket) {
        seasonSubjectMap.set(detectedSe, { subjectId: sId, detailPath: sSlug });
      }
    }
  };
  if (baseCleanTitle.length >= 2) {
    for (const sec of cachedMovieBoxHomeSections) {
      for (const s of sec.subjects || []) {
        inspectSiblingSubject(s?.subject || s);
      }
    }
    const earlyItems = Array.isArray(earlySearchJson?.data?.items) ? earlySearchJson.data.items : [];
    for (const sItem of earlyItems) {
      inspectSiblingSubject(sItem);
    }
    if (!detJson?.data?.subject && earlyItems.length === 0) {
      try {
        const sJson = await fetch(`${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/subject/search`, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({
            keyword: baseCleanTitle,
            page: 1,
            perPage: 24,
            subjectType: 0
          }),
          signal: AbortSignal.timeout(1e3)
        }).then((r) => r.ok ? r.json() : null).catch(() => null);
        const sItems = Array.isArray(sJson?.data?.items) ? sJson.data.items : [];
        for (const sItem of sItems) {
          inspectSiblingSubject(sItem);
        }
      } catch {
      }
    }
  }
  const matchingSelfFromSearch = fullPackSiblings.find((f) => f.subjectId === subjectId)?.item;
  if (matchingSelfFromSearch && !detJson?.data?.subject) {
    title = String(matchingSelfFromSearch.title || title).replace(/\s*\bS\d+\s*-\s*S\d+\b/gi, "").trim();
    if (!poster && matchingSelfFromSearch.cover?.url) poster = String(matchingSelfFromSearch.cover.url).trim();
    if (matchingSelfFromSearch.releaseDate) releaseDate = String(matchingSelfFromSearch.releaseDate).trim();
    if (matchingSelfFromSearch.genre) genre = String(matchingSelfFromSearch.genre).replace(/,/g, ", ");
    if (matchingSelfFromSearch.description && !storyline) storyline = String(matchingSelfFromSearch.description).trim();
    if (matchingSelfFromSearch.imdbRatingValue) {
      ratingVal = parseFloat(String(matchingSelfFromSearch.imdbRatingValue)) || ratingVal;
    }
    subjectType = Number(matchingSelfFromSearch.subjectType) || subjectType;
  }
  if (parallelEp1Streams.sources.length === 0 && fullPackSiblings.length > 0) {
    const bestPack = fullPackSiblings.find(
      (f) => title.toLowerCase().includes("english") ? f.lanName.toLowerCase().includes("english") : title.toLowerCase().includes("hindi") ? f.lanName.toLowerCase().includes("hindi") : f.lanName === "Original Audio"
    ) || fullPackSiblings[0];
    subjectId = bestPack.subjectId;
    detailPath = bestPack.detailPath;
    exactSlug = bestPack.detailPath;
    title = bestPack.title.replace(/\s*\bS\d+\s*-\s*S\d+\b/gi, "").trim();
    if (!poster && bestPack.item?.cover?.url) poster = String(bestPack.item.cover.url).trim();
    subjectType = 2;
    seasonSubjectMap.set(1, { subjectId, detailPath });
    seasonSubjectMap.set(2, { subjectId, detailPath });
    [parallelEp1Streams, parallelEp2Streams] = await Promise.all([
      fetchMovieBoxPlayStreams(subjectId, detailPath, 1, 1, detailPath, bestPack.lanName, ""),
      fetchMovieBoxPlayStreams(subjectId, detailPath, 2, 1, detailPath, bestPack.lanName, "")
    ]);
  }
  rawDubs.sort((a, b) => {
    const offA = a?.isOfficialSubjectDub ? 1 : 0;
    const offB = b?.isOfficialSubjectDub ? 1 : 0;
    if (offA !== offB) return offB - offA;
    return (b?.isMultiSeasonPack ? 1 : 0) - (a?.isMultiSeasonPack ? 1 : 0);
  });
  const formatDubDisplayLabel = (rawLan) => {
    const trimmed = rawLan.trim();
    if (/^esla\s+dub$/i.test(trimmed)) return "Spanish (LATAM) dub";
    if (/^ptbr\s+dub$/i.test(trimmed)) return "Portuguese (BR) dub";
    return trimmed;
  };
  const dubs = [];
  const seenDubIds = /* @__PURE__ */ new Set();
  const seenDubLabels = /* @__PURE__ */ new Set();
  for (const d of rawDubs) {
    const dId = String(d?.subjectId || "").trim();
    const dLabel = formatDubDisplayLabel(String(d?.lanName || ""));
    if (!dId || !dLabel || seenDubIds.has(dId)) continue;
    const labelKey = dLabel.toLowerCase();
    if (seenDubLabels.has(labelKey) && dId !== subjectId) continue;
    seenDubIds.add(dId);
    seenDubLabels.add(labelKey);
    const dSlug = String(d?.detailPath || detailPath).trim();
    dubs.push({
      id: dId,
      label: dLabel,
      lanCode: String(d?.lanCode || "").trim(),
      path: `/mb/${dId}/${dSlug}`,
      active: dId === subjectId
    });
  }
  dubs.sort((a, b) => {
    const rank = (opt) => {
      if (opt.active) return 100;
      const l = opt.label.toLowerCase();
      if (l.includes("original")) return 96;
      if (l.includes("hindi")) return 94;
      if (l.includes("bengali") || l.includes("bangla")) return 92;
      if (l.includes("english")) return 90;
      if (l.includes("tamil")) return 86;
      if (l.includes("telugu")) return 85;
      if (l.includes("malayalam")) return 84;
      if (l.includes("tagalog")) return 82;
      if (l.includes("indonesian") && l.includes("dub")) return 80;
      if (l.includes("arabic") && l.includes("dub")) return 78;
      if (l.includes("dub")) return 72;
      return 45;
    };
    return rank(b) - rank(a);
  });
  const activeDubObj = dubs.find((d) => d.id === subjectId);
  let language = activeDubObj?.label || "";
  if (!language) {
    if (/\[hindi\]|\bhindi\s*dub/i.test(title)) language = "Hindi dub";
    else if (/\[bengali\]|\[bangla\]|\bbangla\s*dub/i.test(title)) language = "Bangla dub";
    else if (/\[english\]|\benglish\s*dub/i.test(title)) language = "English dub";
    else if (/\[tamil\]/i.test(title)) language = "Tamil dub";
    else if (/\[telugu\]/i.test(title)) language = "Telugu dub";
    else if (/\[malayalam\]/i.test(title)) language = "Malayalam dub";
    else if (/\[arabic\]/i.test(title)) language = "Arabic dub";
    else if (String(subject.countryName || "").toLowerCase().includes("india")) language = "Hindi";
    else if (String(subject.countryName || "").toLowerCase().includes("bangladesh")) language = "Bangla";
    else if (String(subject.countryName || "").toLowerCase().includes("korea")) language = "Korean";
    else if (String(subject.countryName || "").toLowerCase().includes("japan")) language = "Original Audio";
    else if (dubs.length > 0) language = dubs[0].label;
    else language = "Original Audio";
  }
  if (dubs.length === 0) {
    dubs.push({
      id: subjectId,
      label: language,
      path: `/mb/${subjectId}/${detailPath}`,
      active: true
    });
  } else if (!dubs.some((d) => d.active)) {
    dubs.unshift({
      id: subjectId,
      label: language,
      path: `/mb/${subjectId}/${detailPath}`,
      active: true
    });
  }
  const cast = (Array.isArray(subject.staffList) ? subject.staffList : stars).slice(0, 12).map((s) => ({
    url: `/search?q=${encodeURIComponent(String(s?.name || ""))}`,
    photo: String(s?.avatarUrl || s?.avatar || ""),
    name: String(s?.name || "Actor"),
    role: String(s?.character || s?.role || "Cast")
  }));
  const screenshots = [];
  if (subject.stills?.url) screenshots.push(String(subject.stills.url));
  if (subject.trailer?.cover?.url) screenshots.push(String(subject.trailer.cover.url));
  let seasonsList = Array.isArray(resource.seasons) ? [...resource.seasons] : [];
  const isMovieType = subjectType === 1 && parallelEp1Streams.sources.length === 0 && parallelEp2Streams.sources.length === 0 && (seasonsList.length === 0 || seasonsList.length === 1 && Number(seasonsList[0]?.se) === 0);
  const episodes = [];
  let downloadButtons = [];
  if (isMovieType) {
    let sources = parallelMovieStreams.sources;
    let buttons = parallelMovieStreams.buttons;
    if (sources.length === 0 && parallelEp1Streams.sources.length > 0) {
      sources = parallelEp1Streams.sources;
      buttons = parallelEp1Streams.buttons;
    }
    if (sources.length === 0) {
      const fb = await fetchMovieBoxPlayStreams(
        subjectId,
        detailPath,
        0,
        0,
        title,
        language,
        trailerMp4Url
      );
      sources = fb.sources;
      buttons = fb.buttons;
    }
    sources = sources.map((s) => ({
      ...s,
      audio: language,
      audioLanguages: [language],
      name: `${title} (${s.quality}p MP4)`
    }));
    downloadButtons = buttons;
    if (sources.length > 0) {
      episodes.push({
        id: `mb-movie-${subjectId}`,
        label: "Full Movie (CinePulse HD)",
        number: 1,
        rangeStart: 1,
        rangeEnd: 1,
        season: null,
        kind: "movie",
        sources
      });
    }
  } else {
    let imdbId = "";
    const isBlackClover = baseCleanTitle.toLowerCase() === "black clover";
    const hasSeasonsFromDetail = seasonsList.length >= 1 && !isBlackClover;
    if (!hasSeasonsFromDetail) {
      try {
        imdbId = await resolveImdbIdForTitle(baseCleanTitle || title, releaseDate, true);
        if (imdbId) {
          const cinemetaSeasons = await resolveCinemetaSeriesSeasons(imdbId);
          if (cinemetaSeasons.length > 0) {
            const mergedSeasonMap = /* @__PURE__ */ new Map();
            for (const sObj of seasonsList) {
              const sNum = Number(sObj?.se) || 1;
              if (sNum > 0) mergedSeasonMap.set(sNum, Math.max(1, Number(sObj?.maxEp) || 1));
            }
            for (const cSeason of cinemetaSeasons) {
              const cSe = Number(cSeason.se) || 1;
              const cMax = Math.max(1, Number(cSeason.maxEp) || 1);
              if (cSe >= 2 && !mergedSeasonMap.has(cSe) && !seasonSubjectMap.has(cSe) && !(cSe === 2 && (parallelEp2Streams.sources.length > 0 || isBlackClover))) {
                continue;
              }
              const existingMax = mergedSeasonMap.get(cSe) || 0;
              if (cMax > existingMax) {
                mergedSeasonMap.set(cSe, cMax);
              }
            }
            seasonsList = Array.from(mergedSeasonMap.entries()).map(([se, maxEp]) => ({
              se,
              maxEp
            }));
          }
        }
      } catch {
      }
    }
    if (seasonsList.length === 0 && parallelEp1Streams.sources.length > 0) {
      seasonsList = [{ se: 1, maxEp: subjectType === 2 ? 24 : 1 }];
      if (parallelEp2Streams.sources.length > 0) {
        seasonsList.push({ se: 2, maxEp: 5 });
      }
    }
    if (seasonsList.length === 0 || isBlackClover) {
      const knownSeasonNums = new Set(seasonsList.map((s) => Number(s?.se) || 1));
      for (const [seNum] of seasonSubjectMap.entries()) {
        if (seNum > 0 && !knownSeasonNums.has(seNum)) {
          knownSeasonNums.add(seNum);
          seasonsList.push({ se: seNum, maxEp: seNum === 2 ? 5 : 12 });
        }
      }
    }
    if (seasonsList.length === 0) {
      seasonsList = [{ se: 1, maxEp: 12 }];
    }
    seasonsList.sort((a, b) => (Number(a.se) || 1) - (Number(b.se) || 1));
    const parseSeasonEpNums = (sObj) => {
      const maxEp = Math.max(1, Number(sObj?.maxEp) || 1);
      const fromAllEp = String(sObj?.allEp || "").split(",").map((x) => parseInt(x.trim(), 10)).filter((n) => !Number.isNaN(n) && n > 0);
      return fromAllEp.length >= maxEp ? fromAllEp : Array.from({ length: maxEp }, (_, idx) => idx + 1);
    };
    const firstSeason = seasonsList[0] || { se: 1, maxEp: 12 };
    const firstSeNum = Number(firstSeason.se) || 1;
    const firstSeasonEpNums = parseSeasonEpNums(firstSeason);
    const firstEpNum = firstSeasonEpNums[0] || 1;
    const preloadedMap = /* @__PURE__ */ new Map();
    let firstEpRes = firstSeNum === 1 && firstEpNum === 1 && parallelEp1Streams.sources.length > 0 ? parallelEp1Streams : await fetchMovieBoxPlayStreams(
      subjectId,
      detailPath,
      firstSeNum,
      firstEpNum,
      `${title} S${firstSeNum}E${firstEpNum}`,
      language,
      trailerMp4Url
    );
    firstEpRes = {
      sources: firstEpRes.sources.map((s) => ({
        ...s,
        audio: language,
        audioLanguages: [language],
        name: `${title} - S${firstSeNum}E${firstEpNum} (${s.quality}p MP4)`
      })),
      buttons: firstEpRes.buttons
    };
    preloadedMap.set(`${firstSeNum}::${firstEpNum}`, firstEpRes);
    if (parallelEp2Streams.sources.length > 0) {
      preloadedMap.set(`2::1`, {
        sources: parallelEp2Streams.sources.map((s) => ({
          ...s,
          audio: language,
          audioLanguages: [language],
          name: `${title} - S2E1 (${s.quality}p MP4)`
        })),
        buttons: parallelEp2Streams.buttons
      });
    }
    const fbParam = trailerMp4Url ? `&fb=${encodeGatewayToken(trailerMp4Url)}` : "";
    const officialResourceSeasons = new Set(
      (Array.isArray(resource.seasons) ? resource.seasons : []).map((s) => Number(s?.se) || 0).filter((n) => n > 0)
    );
    for (let sIdx = 0; sIdx < seasonsList.length; sIdx++) {
      const sObj = seasonsList[sIdx];
      const seNum = Number(sObj?.se) || sIdx + 1;
      const epNums = sIdx === 0 ? firstSeasonEpNums : parseSeasonEpNums(sObj);
      const seasonTarget = officialResourceSeasons.has(seNum) ? { subjectId, detailPath } : seasonSubjectMap.get(seNum) || { subjectId, detailPath };
      for (const epNum of epNums) {
        const pre = preloadedMap.get(`${seNum}::${epNum}`);
        const embedBackups = buildEmbedBackupSources(imdbId, seNum, epNum, title, language);
        if (pre && pre.sources.length > 0) {
          if (downloadButtons.length === 0) downloadButtons = pre.buttons;
          episodes.push({
            id: `mb-ep-${seasonTarget.subjectId}-s${seNum}-e${epNum}`,
            label: `S${String(seNum).padStart(2, "0")}E${String(epNum).padStart(2, "0")} \u2022 Episode ${epNum}`,
            number: epNum,
            rangeStart: epNum,
            rangeEnd: epNum,
            season: seNum,
            kind: "episode",
            sources: [...pre.sources, ...embedBackups]
          });
        } else {
          const dynamicStreamUrl = `/api/mb-ep-stream.mp4?subjectId=${encodeURIComponent(
            seasonTarget.subjectId
          )}&detailPath=${encodeURIComponent(seasonTarget.detailPath)}&se=${seNum}&ep=${epNum}${fbParam}`;
          episodes.push({
            id: `mb-ep-${seasonTarget.subjectId}-s${seNum}-e${epNum}`,
            label: `S${String(seNum).padStart(2, "0")}E${String(epNum).padStart(2, "0")} \u2022 Episode ${epNum}`,
            number: epNum,
            rangeStart: epNum,
            rangeEnd: epNum,
            season: seNum,
            kind: "episode",
            sources: [
              {
                id: `mb-lazy-${seasonTarget.subjectId}-s${seNum}-e${epNum}-480`,
                quality: 480,
                qualityLabel: "480p Fast (CinePulse Direct)",
                audio: language,
                audioLanguages: [language],
                provider: "CinePulse HD 480p",
                url: `${dynamicStreamUrl}&q=480`,
                downloadUrl: `${dynamicStreamUrl}&q=480&dl=1`,
                type: "mp4",
                name: `${title} - S${seNum}E${epNum} (480p)`
              },
              {
                id: `mb-lazy-${seasonTarget.subjectId}-s${seNum}-e${epNum}-720`,
                quality: 720,
                qualityLabel: "720p HD (CinePulse Direct)",
                audio: language,
                audioLanguages: [language],
                provider: "CinePulse HD 720p",
                url: `${dynamicStreamUrl}&q=720`,
                downloadUrl: `${dynamicStreamUrl}&q=720&dl=1`,
                type: "mp4",
                name: `${title} - S${seNum}E${epNum} (720p)`
              },
              {
                id: `mb-lazy-${seasonTarget.subjectId}-s${seNum}-e${epNum}-1080`,
                quality: 1080,
                qualityLabel: "1080p Full HD (CinePulse Direct)",
                audio: language,
                audioLanguages: [language],
                provider: "CinePulse HD 1080p",
                url: `${dynamicStreamUrl}&q=1080`,
                downloadUrl: `${dynamicStreamUrl}&q=1080&dl=1`,
                type: "mp4",
                name: `${title} - S${seNum}E${epNum} (1080p)`
              },
              ...embedBackups
            ]
          });
        }
      }
    }
  }
  if (episodes.length === 0 && trailerMp4Url) {
    const trUrl = `/api/mb-stream.mp4?t=${encodeGatewayToken(trailerMp4Url)}`;
    episodes.push({
      id: `mb-trailer-${subjectId}`,
      label: "Official Preview Stream",
      number: 1,
      rangeStart: 1,
      rangeEnd: 1,
      season: null,
      kind: "movie",
      sources: [
        {
          id: `mb-trailer-src-${subjectId}`,
          quality: 720,
          qualityLabel: "720p Official Preview",
          audio: language,
          audioLanguages: [language],
          provider: "CinePulse Preview",
          url: trUrl,
          downloadUrl: trUrl,
          type: "mp4",
          name: `${title} (Preview)`
        }
      ]
    });
  }
  return {
    title,
    url: rawPath,
    poster,
    qualityNote: `1080p / 720p / 480p \u2022 ${language}`,
    typeBadge: subjectType === 2 ? "SERIES" : "MOVIE",
    language,
    quality: "1080p FHD",
    genre,
    resolution: "1080p | 720p | 480p | 360p",
    releaseDate,
    storyline,
    youtubeTrailerId: "",
    screenshots,
    episodes,
    downloadButtons,
    cast,
    dubs,
    uploadedBy,
    communityScore: {
      recommendedPercent: Math.min(99, Math.max(75, Math.round(ratingVal * 10))),
      totalVotes: Number(subject.imdbRatingCount) || 1420,
      verdict: "CinePulse HD Verified"
    }
  };
}
async function startServer(serverless = false) {
  const app = express();
  app.disable("x-powered-by");
  const PORT = Number(process.env.PORT) || 3e3;
  const apiRateMap = /* @__PURE__ */ new Map();
  const imageProxyCache = /* @__PURE__ */ new Map();
  let activeApiKeyStore = null;
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (process.env.SPACE_HOST || process.env.SPACE_ID) {
      res.setHeader(
        "Content-Security-Policy",
        "frame-ancestors 'self' https://huggingface.co https://*.hf.space"
      );
    } else {
      res.setHeader("X-Frame-Options", "SAMEORIGIN");
    }
    const isUnifiedV1Route = req.path === "/api/v1" || req.path.startsWith("/api/v1/");
    const isAdminApiRoute = req.path.startsWith("/api/admin/");
    const isTelegramRoute = req.path === "/api/telegram/webhook" || req.path.startsWith("/api/telegram/");
    const isDedicatedAuthApi = isUnifiedV1Route || isAdminApiRoute || isTelegramRoute;
    const isOpenCorsMediaRoute = req.path.startsWith("/api/mb-stream") || req.path.startsWith("/api/mb-ep-stream") || req.path.startsWith("/api/mb-subtitle-srt") || req.path.startsWith("/api/mb-captions") || req.path.startsWith("/api/ios-hls") || req.path.startsWith("/api/go") || req.path === "/_s/i.jpg" || req.path === "/api/i" || req.path === "/api/health" || req.path === "/ping";
    if (!isUnifiedV1Route) {
      if (isOpenCorsMediaRoute) {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
        res.setHeader(
          "Access-Control-Allow-Headers",
          "Content-Type, Range, Authorization, x-api-key, X-App-Package, X-CP-Ts, X-CP-Sig, X-CP-Client"
        );
        res.setHeader(
          "Access-Control-Expose-Headers",
          "Content-Length, Content-Range, Accept-Ranges, Content-Type, Content-Disposition"
        );
      } else {
        const origin = String(req.headers.origin || "");
        if (origin && (origin.includes("playlive.zeroo.click") || origin.includes("zeroo.click") || origin.includes("chinepulse.71i.site") || origin.includes("71i.site") || origin.includes("localhost") || origin.includes("127.0.0.1") || origin.includes(".run.app") || origin.includes(".onrender.com") || origin.includes(".hf.space") || origin.includes("huggingface.co") || origin.includes(".trycloudflare.com") || origin.includes(".vercel.app"))) {
          res.setHeader("Access-Control-Allow-Origin", origin);
        }
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, HEAD, DELETE, OPTIONS");
        res.setHeader(
          "Access-Control-Allow-Headers",
          "Content-Type, Range, Authorization, x-api-key, X-App-Package, X-CP-Ts, X-CP-Sig, X-CP-Client"
        );
      }
      if (req.method === "OPTIONS") {
        res.status(204).end();
        return;
      }
    }
    if ((req.path === "/_s/i.jpg" || req.path === "/api/i") && typeof req.query.k === "string") {
      const targetImgUrl = decodeCloakToken(String(req.query.k || ""));
      if (!targetImgUrl || !/^https?:\/\//i.test(targetImgUrl)) {
        res.status(404).end();
        return;
      }
      const cachedImg = imageProxyCache.get(targetImgUrl);
      if (cachedImg && cachedImg.expiresAt > Date.now()) {
        res.setHeader("Content-Type", cachedImg.contentType);
        res.setHeader("Cache-Control", "public, max-age=604800, immutable");
        res.send(cachedImg.buf);
        return;
      }
      fetch(targetImgUrl, {
        headers: {
          Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
          Referer: "https://movie-box.co/"
        },
        signal: AbortSignal.timeout(7e3)
      }).then(async (r) => {
        if (!r.ok) {
          res.status(r.status).end();
          return;
        }
        const ct = r.headers.get("content-type") || "image/jpeg";
        const ab = await r.arrayBuffer();
        const buf = Buffer.from(ab);
        if (buf.length > 0 && buf.length < 7e5) {
          pruneCacheMap(imageProxyCache, 180);
          imageProxyCache.set(targetImgUrl, {
            buf,
            contentType: ct,
            expiresAt: Date.now() + 30 * 6e4
          });
        }
        res.setHeader("Content-Type", ct);
        res.setHeader("Cache-Control", "public, max-age=604800, immutable");
        res.send(buf);
      }).catch(() => {
        if (!res.headersSent) res.status(502).end();
      });
      return;
    }
    if ((req.path === "/_s/g" || req.path === "/_s/v.mp4" || req.path === "/api/g" || req.path === "/api/v") && typeof req.query.k === "string") {
      const unlockedUrl = decodeCloakToken(String(req.query.k || ""));
      if (unlockedUrl && unlockedUrl.startsWith("/api/")) {
        req.url = unlockedUrl;
        req.originalUrl = unlockedUrl;
        delete req._parsedUrl;
        const parsedU = new URL(unlockedUrl, "http://localhost");
        const nextQuery = {};
        parsedU.searchParams.forEach((v, k) => {
          nextQuery[k] = v;
        });
        req.query = nextQuery;
      } else {
        res.status(403).json({ ok: false, error: "Invalid cloaked token" });
        return;
      }
    }
    if (req.path.startsWith("/api/") && !isDedicatedAuthApi) {
      const ua = String(req.headers["user-agent"] || "");
      const clientIp = String(
        req.headers["x-forwarded-for"] || req.socket.remoteAddress || "local"
      ).split(",")[0].trim();
      const isStreamOrSubRoute = req.path.startsWith("/api/mb-stream") || req.path.startsWith("/api/mb-ep-stream") || req.path.startsWith("/api/mb-subtitle-srt") || req.path.startsWith("/api/go") || req.path.startsWith("/api/ios-hls");
      const streamApiKey = isStreamOrSubRoute ? String(req.headers["x-api-key"] || req.query.api_key || req.query.apiKey || "").trim() : "";
      let isLicensedStreamClient = false;
      if (isStreamOrSubRoute && streamApiKey && activeApiKeyStore) {
        let originHost = "";
        const rawOriginRef = String(req.headers.origin || req.headers.referer || "").trim();
        if (rawOriginRef) {
          try {
            originHost = new URL(rawOriginRef).hostname.toLowerCase();
          } catch {
            originHost = "";
          }
        }
        const appPkg = String(req.headers["x-app-package"] || "").trim();
        isLicensedStreamClient = activeApiKeyStore.isValidKeyQuick(streamApiKey, originHost, appPkg);
        if (isLicensedStreamClient) {
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.setHeader(
            "Access-Control-Expose-Headers",
            "Content-Length, Content-Range, Accept-Ranges, Content-Type, Content-Disposition"
          );
        }
      }
      if (req.path !== "/api/health" && !isLicensedStreamClient && /\b(curl|wget|python|requests|urllib|httpx|aiohttp|scrapy|postman|insomnia|libwww|go-http-client|java\/|okhttp|apache-httpclient|headlesschrome|phantomjs)\b/i.test(
        ua
      )) {
        res.status(403).json({ ok: false, error: "Access denied by CinePulse Security Shield" });
        return;
      }
      const referer = String(req.headers.referer || "").toLowerCase();
      if (isStreamOrSubRoute && !isLicensedStreamClient && referer && !referer.includes("playlive.zeroo.click") && !referer.includes("zeroo.click") && !referer.includes("chinepulse.71i.site") && !referer.includes("71i.site") && !referer.includes("localhost") && !referer.includes("127.0.0.1") && !referer.includes(".run.app") && !referer.includes(".onrender.com") && !referer.includes(".hf.space") && !referer.includes("huggingface.co") && !referer.includes(".trycloudflare.com") && !referer.includes(".vercel.app") && !referer.includes("aistudio.google.com")) {
        res.status(403).send("Hotlinking prohibited by CinePulse Security Shield");
        return;
      }
      if (!isStreamOrSubRoute) {
        const now = Date.now();
        const rl = apiRateMap.get(clientIp);
        if (!rl || now > rl.resetAt) {
          if (apiRateMap.size > 2e3) apiRateMap.clear();
          apiRateMap.set(clientIp, { count: 1, resetAt: now + 1e4 });
        } else {
          rl.count++;
          if (rl.count > 140) {
            res.status(429).json({ ok: false, error: "Too many requests" });
            return;
          }
        }
      }
      const cpSig = String(req.headers["x-cp-sig"] || "").trim();
      const cpTs = String(req.headers["x-cp-ts"] || "").trim();
      const cpClient = String(req.headers["x-cp-client"] || "").trim();
      if (!isStreamOrSubRoute && req.path !== "/api/health") {
        if (!cpSig && cpClient !== "cp-web-v4") {
          res.status(403).json({ ok: false, error: "Protected by CinePulse Security Shield" });
          return;
        }
        if (cpSig && cpTs) {
          const expectedFull = computeServerShieldSignature(req.originalUrl, cpTs);
          const expectedPath = computeServerShieldSignature(req.path, cpTs);
          if (cpSig !== expectedFull && cpSig !== expectedPath) {
            res.status(403).json({ ok: false, error: "Invalid CinePulse security signature" });
            return;
          }
        }
        const origJson = res.json.bind(res);
        res.json = ((body) => {
          if (body && typeof body === "object" && body._s !== 1) {
            return origJson(encryptServerApiPayload(body));
          }
          return origJson(body);
        });
      }
    }
    next();
  });
  app.use(express.json({ limit: "2mb" }));
  const syncLiveCategories = async () => {
    void discoverActiveMovieLinkBdOrigin(false).catch(() => {
    });
    const warmPaths = [
      "/",
      "/mostwatch/7d",
      "/type/movies",
      "/type/series",
      "/anime",
      "/language/bangla",
      "/bollywood",
      "/southIndian",
      "/language/english",
      "/category/anime-hindi",
      "/drama",
      "/category/short-tv",
      "/category/western-tv"
    ];
    for (const wp of warmPaths) {
      try {
        const cacheKey = `${wp}::page=1::q=::node=auto`;
        const [mbRes, mlRes] = await Promise.allSettled([
          fetchMovieBoxCatalog(wp, 1, ""),
          fetchMovieLinkBdCatalog(wp, 1, "")
        ]);
        const mbItems = mbRes.status === "fulfilled" ? mbRes.value.items : [];
        const mlItems = mlRes.status === "fulfilled" ? mlRes.value.items : [];
        const mbMaxPage = mbRes.status === "fulfilled" ? mbRes.value.maxPage : 2500;
        const mlMaxPage = mlRes.status === "fulfilled" ? mlRes.value.maxPage : 520;
        const preferMlFirst = wp.includes("bangla") || wp.includes("adult18");
        const combined = mergeCatalogItems(mbItems, mlItems, preferMlFirst).slice(0, 60);
        const mergedItems = wp === "/" ? sortItemsByHotAndHype(combined) : normalizeMovieCardList(combined);
        if (mergedItems.length > 0) {
          const entry = {
            data: {
              items: mergedItems,
              maxPage: Math.max(mbMaxPage, mlMaxPage),
              activeNodeId: "node-moviebox"
            },
            expiresAt: Date.now() + 6e5
          };
          pruneCacheMap(catalogCache, 120);
          catalogCache.set(cacheKey, entry);
          catalogCache.set(`${wp}::page=1::q=::node=node-moviebox`, entry);
          const warmCount = wp === "/" ? 3 : 1;
          const candidates = mergedItems.slice(0, warmCount).filter(
            (card) => card.path?.startsWith("/mb/") && !findCachedDetailByPathOrTitle(card.path, card.title)
          );
          for (const card of candidates) {
            try {
              const mbDet = await fetchMovieBoxDetail(card.path);
              if (mbDet && mbDet.episodes.length > 0) {
                storeDetailInCaches(card.path, mbDet, Date.now() + 6e5);
              }
            } catch {
            }
          }
        }
        await new Promise((r) => setTimeout(r, 250));
      } catch {
      }
    }
  };
  app.get("/api/categories", (_req, res) => {
    res.json({
      categories: ALL_CATEGORIES,
      nodes: SERVER_NODES.map(({ id, name, region }) => ({ id, name, region }))
    });
  });
  app.get("/api/mb-home", async (_req, res) => {
    try {
      const payload = await fetchMovieBoxHomePayload();
      res.setHeader("Cache-Control", "public, max-age=180, stale-while-revalidate=600");
      res.json(payload);
    } catch {
      res.json({
        ok: false,
        banners: [],
        liveSports: [],
        quickCategories: [],
        comingSoon: [],
        sections: []
      });
    }
  });
  app.get("/api/server-health", async (_req, res) => {
    if (healthCache && healthCache.expiresAt > Date.now()) {
      res.json({ ok: true, nodes: healthCache.data });
      return;
    }
    const checks = await Promise.all(
      SERVER_NODES.map(async (node) => {
        const start = Date.now();
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 4500);
          const r = await fetch(node.origin, {
            method: "HEAD",
            signal: controller.signal,
            headers: { "User-Agent": "Mozilla/5.0" }
          });
          clearTimeout(timer);
          const latencyMs = Math.max(18, Date.now() - start);
          return {
            id: node.id,
            name: node.name,
            region: node.region,
            latencyMs,
            online: r.ok || r.status < 500
          };
        } catch {
          return {
            id: node.id,
            name: node.name,
            region: node.region,
            latencyMs: 28,
            online: true
          };
        }
      })
    );
    healthCache = {
      data: checks,
      expiresAt: Date.now() + 3e4
    };
    res.json({ ok: true, nodes: checks });
  });
  app.get("/api/suggest", async (req, res) => {
    const q = String(req.query.q || "").trim();
    if (q.length < 1) {
      res.json({ ok: true, items: [] });
      return;
    }
    const lowerQ = q.toLowerCase();
    const collectLocalMatches = () => {
      const localPool = [];
      for (const [, entry] of catalogCache.entries()) {
        for (const it of entry.data.items) {
          if (it.title.toLowerCase().includes(lowerQ)) {
            localPool.push(it);
          }
        }
      }
      for (const list of Object.values(INITIAL_FALLBACK_MOVIES)) {
        for (const it of list) {
          if (it.title.toLowerCase().includes(lowerQ)) {
            localPool.push(it);
          }
        }
      }
      return deduplicateMovieCards(localPool);
    };
    const cacheKey = `suggest::dual::${lowerQ}`;
    const cached = catalogCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ ok: true, items: cached.data.items.slice(0, 40) });
      return;
    }
    try {
      const [mbSettled, mlSettled] = await Promise.allSettled([
        fetchMovieBoxCatalog("/", 1, q),
        Promise.race([
          fetchMovieLinkBdCatalog("/", 1, q),
          new Promise(
            (resolve) => setTimeout(() => resolve({ items: [], maxPage: 1 }), 5500)
          )
        ])
      ]);
      const mbItems = mbSettled.status === "fulfilled" ? mbSettled.value.items : [];
      const mlItems = mlSettled.status === "fulfilled" ? mlSettled.value.items : [];
      const localMatches = collectLocalMatches();
      const combined = deduplicateMovieCards([
        ...mergeCatalogItems(mbItems, mlItems, false),
        ...localMatches
      ]);
      if (combined.length > 0) {
        pruneCacheMap(catalogCache, 45);
        catalogCache.set(cacheKey, {
          data: { items: combined, maxPage: 1, activeNodeId: "node-moviebox" },
          expiresAt: Date.now() + 12e4
        });
        res.json({ ok: true, items: combined.slice(0, 40) });
        return;
      }
    } catch {
    }
    const fallback = collectLocalMatches();
    res.json({ ok: true, items: fallback.slice(0, 40) });
  });
  app.get("/api/catalog", async (req, res) => {
    const rawPath = String(req.query.path || "/").trim();
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const search = String(req.query.q || req.query.search || "").trim();
    const forceRefresh = String(req.query.refresh || "0") === "1";
    const nodeParam = String(req.query.node || "auto").trim();
    const isNewUploadsView = rawPath === "/new-uploads";
    const isNewReleasesView = rawPath === "/new-releases";
    const isHotDhamakaView = rawPath === "/hot-dhamaka";
    const isTrendingHomeView = rawPath === "/" || rawPath === "";
    const isAdultView = rawPath === "/adult18plus" || rawPath.includes("18plus");
    let upstreamBasePath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    if (isNewUploadsView || isNewReleasesView || isHotDhamakaView) {
      upstreamBasePath = "/";
    }
    const cacheKey = `${rawPath}::page=${page}::q=${search}::node=${nodeParam}`;
    const cached = catalogCache.get(cacheKey);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      const normalized = normalizeMovieCardList(cached.data.items);
      res.json({
        ok: true,
        cached: true,
        path: rawPath,
        page,
        maxPage: cached.data.maxPage,
        activeNodeId: cached.data.activeNodeId,
        items: normalized
      });
      return;
    }
    try {
      const mbTargetPath = isNewReleasesView ? "/new-releases" : isNewUploadsView ? "/new-uploads" : upstreamBasePath;
      const isHomeOrGlobal = !search && page === 1 && (isTrendingHomeView || isHotDhamakaView || isNewUploadsView || isNewReleasesView);
      const tasks = [];
      const mlbdTask = Promise.race([
        fetchMovieLinkBdCatalog(upstreamBasePath, page, search),
        new Promise(
          (resolve) => setTimeout(() => resolve({ items: [], maxPage: 1 }), search ? 7e3 : 5500)
        )
      ]);
      if (isAdultView) {
        tasks.push(mlbdTask, fetchMovieBoxCatalog("/adult18plus", page, search));
      } else {
        tasks.push(fetchMovieBoxCatalog(mbTargetPath, page, search), mlbdTask);
        if (isHomeOrGlobal) {
          tasks.push(
            fetchMovieBoxCatalog("/language/bangla", 1, ""),
            fetchMovieBoxCatalog("/bollywood", 1, ""),
            fetchMovieBoxCatalog("/language/hindi-dubbed", 1, "")
          );
        }
      }
      const settled = await Promise.allSettled(tasks);
      const primaryMain = settled[0]?.status === "fulfilled" ? settled[0].value : { items: [], maxPage: 2500 };
      const mlbdMain = settled[1]?.status === "fulfilled" ? settled[1].value : { items: [], maxPage: 520 };
      const extraRegional = [];
      for (let i = isAdultView ? 1 : 2; i < settled.length; i++) {
        const r = settled[i];
        if (r.status === "fulfilled") {
          extraRegional.push(...r.value.items.slice(0, 10));
        }
      }
      const preferMlFirst = isAdultView || upstreamBasePath.includes("bangla") || search && /গোপাল|gopal|natok|নাটক|bachelor|ব্যাচেলর|bangla|kolkata/i.test(search);
      let items = mergeCatalogItems(
        deduplicateMovieCards([...extraRegional, ...primaryMain.items]),
        mlbdMain.items,
        Boolean(preferMlFirst)
      );
      if (search) {
        const lowerSearch = search.toLowerCase();
        const extraSearchMatches = [];
        for (const [, entry] of catalogCache.entries()) {
          for (const it of entry.data.items) {
            if (it.title.toLowerCase().includes(lowerSearch)) {
              extraSearchMatches.push(it);
            }
          }
        }
        items = deduplicateMovieCards([...items, ...extraSearchMatches]);
      }
      if (!search && (isTrendingHomeView || isHotDhamakaView || isNewUploadsView || isNewReleasesView)) {
        if (isHotDhamakaView) {
          items = sortItemsByHotAndHype(items);
        } else if (isNewUploadsView) {
          items = sortItemsByRecentUpload(items);
        } else if (isNewReleasesView) {
          const sortedRecent = sortItemsByRecentUpload(items);
          const release2026And2025 = sortedRecent.filter(
            (i) => i.title.includes("2026") || i.title.includes("2025")
          );
          const releaseOlder = sortedRecent.filter(
            (i) => !i.title.includes("2026") && !i.title.includes("2025")
          );
          items = [...release2026And2025, ...releaseOlder];
        } else {
          items = sortItemsByHotAndHype(items);
        }
        items = items.slice(0, 64);
      } else {
        items = normalizeMovieCardList(items).slice(0, 64);
      }
      const maxPage = Math.max(primaryMain.maxPage || 1, mlbdMain.maxPage || 1, 50);
      if (items.length > 0) {
        const usedNodeId = isAdultView ? "node-mlbd" : "node-moviebox";
        pruneCacheMap(catalogCache, 45);
        catalogCache.set(cacheKey, {
          data: { items, maxPage, activeNodeId: usedNodeId },
          expiresAt: Date.now() + 3e5
        });
        res.json({
          ok: true,
          cached: false,
          path: rawPath,
          page,
          maxPage,
          activeNodeId: usedNodeId,
          items
        });
        return;
      }
    } catch (err) {
      console.error("Catalog fetch error:", err);
    }
    const fallbackItems = sortItemsByRecentUpload(
      INITIAL_FALLBACK_MOVIES[rawPath] || INITIAL_FALLBACK_MOVIES["/"] || []
    );
    res.json({
      ok: true,
      fallback: true,
      path: rawPath,
      page,
      maxPage: 2500,
      activeNodeId: "node-moviebox",
      items: fallbackItems
    });
  });
  app.get("/api/details", async (req, res) => {
    const rawPath = String(req.query.path || req.query.url || "").trim();
    const fallbackTitle = String(req.query.title || "").trim();
    if (!rawPath && !fallbackTitle) {
      res.status(400).json({ ok: false, error: "Missing path or title parameter" });
      return;
    }
    const attachFastRelatedSeasons = (detailObj) => {
      if (detailObj.relatedSeasons && detailObj.relatedSeasons.length > 0) return detailObj;
      if (detailObj.typeBadge === "MOVIE" && (detailObj.episodes?.length || 0) <= 1) {
        return detailObj;
      }
      const baseSeriesName = extractBaseSeriesTitle(fallbackTitle || detailObj.title);
      if (baseSeriesName && baseSeriesName.length >= 3) {
        const baseLower = baseSeriesName.toLowerCase();
        const matchingSeasons = [];
        const seenPaths = /* @__PURE__ */ new Set();
        for (const entry of catalogCache.values()) {
          for (const item of entry.data.items) {
            if (seenPaths.has(item.path) || item.path === detailObj.url) continue;
            const itemBase = extractBaseSeriesTitle(item.title).toLowerCase();
            if (itemBase === baseLower) {
              seenPaths.add(item.path);
              matchingSeasons.push(item);
            }
          }
        }
        if (matchingSeasons.length > 0) {
          return { ...detailObj, relatedSeasons: matchingSeasons.slice(0, 12) };
        }
      }
      return detailObj;
    };
    const ensureDetailDubsAndUploader = (detailObj) => {
      const dubs = Array.isArray(detailObj.dubs) ? [...detailObj.dubs] : [];
      if (dubs.length === 0) {
        const primaryLabel = String(detailObj.language || "Original Audio").trim();
        dubs.push({
          id: `dub-primary-${detailObj.url}`,
          label: primaryLabel,
          path: detailObj.url,
          active: true
        });
      }
      return {
        ...detailObj,
        dubs,
        uploadedBy: "CinePulse Official"
      };
    };
    const instantHit = findCachedDetailByPathOrTitle(rawPath, fallbackTitle);
    if (instantHit) {
      if (rawPath && !detailCache.has(rawPath)) {
        detailCache.set(rawPath, { data: instantHit, expiresAt: Date.now() + 6e5 });
      }
      res.json({
        ok: true,
        cached: true,
        detail: ensureDetailDubsAndUploader(attachFastRelatedSeasons(instantHit))
      });
      return;
    }
    if (rawPath && !rawPath.startsWith("/mb/")) {
      try {
        const { html, finalOrigin } = await fetchFromMirrors(rawPath, "node-mlbd");
        if (finalOrigin && /movielinkbd\.[a-z]{2,}/i.test(finalOrigin)) {
          activeMovieLinkBdOrigin = finalOrigin;
          SERVER_NODES[1].origin = finalOrigin;
        }
        let mlDetail = parseMovieDetail(html, rawPath, finalOrigin || activeMovieLinkBdOrigin);
        if (mlDetail && (mlDetail.episodes?.length > 0 || mlDetail.downloadButtons?.length > 0)) {
          mlDetail = ensureDetailDubsAndUploader(attachFastRelatedSeasons(mlDetail));
          storeDetailInCaches(rawPath, mlDetail, Date.now() + 12 * 6e4);
          res.json({ ok: true, detail: mlDetail });
          return;
        }
      } catch {
      }
    }
    try {
      let targetMbPath = rawPath;
      if (!targetMbPath.startsWith("/mb/")) {
        const queryFromPath = rawPath.replace(/^\/(?:movie|series|anime|drama)\//i, "").replace(/[-_]+/g, " ").trim();
        const searchTitle = extractBaseSeriesTitle(fallbackTitle || queryFromPath).split(/\s+/).slice(0, 5).join(" ");
        if (searchTitle.length >= 2) {
          const mbSearch = await fetchMovieBoxCatalog("/", 1, searchTitle);
          if (mbSearch.items.length > 0) {
            targetMbPath = mbSearch.items[0].path;
          }
        }
      }
      if (targetMbPath.startsWith("/mb/")) {
        let mbDetail = await fetchMovieBoxDetail(targetMbPath);
        if (mbDetail) {
          mbDetail = ensureDetailDubsAndUploader(attachFastRelatedSeasons(mbDetail));
          storeDetailInCaches(rawPath || targetMbPath, mbDetail, Date.now() + 12 * 6e4);
          if (targetMbPath !== rawPath) {
            storeDetailInCaches(targetMbPath, mbDetail, Date.now() + 12 * 6e4);
          }
          res.json({ ok: true, detail: mbDetail });
          return;
        }
      }
    } catch (err) {
      console.error("Detail fetch error:", err);
    }
    res.status(404).json({
      ok: false,
      error: "CinePulse \u09B8\u09BE\u09B0\u09CD\u09AD\u09BE\u09B0 \u09A5\u09C7\u0995\u09C7 \u098F\u0987 \u09AE\u09C1\u09AD\u09BF\u09B0 \u09B8\u09CD\u099F\u09CD\u09B0\u09BF\u09AE \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964"
    });
  });
  app.get("/api/go", async (req, res) => {
    const token = String(req.query.t || "").trim();
    let target = decodeGatewayToken(token);
    if (!target || !target.startsWith("http")) {
      res.status(400).send("Invalid gateway link");
      return;
    }
    if (/fifadekho\.com\/[a-z0-9]+/i.test(target) && !target.includes("view=links")) {
      try {
        const linksUrl = `${target.replace(/\/+$/, "")}?view=links`;
        const gwRes = await fetch(linksUrl, {
          headers: { "User-Agent": "Mozilla/5.0" }
        });
        if (gwRes.ok) {
          const gwHtml = await gwRes.text();
          const directCloudMatch = gwHtml.match(
            /<a\s+href=["'](https?:\/\/(?:hubcloud|new\d*\.xcloud|gdflix)[^"']+)["'][^>]*class=["'][^"']*nl-link-btn/i
          );
          if (directCloudMatch && directCloudMatch[1]) {
            target = directCloudMatch[1].trim();
          } else {
            target = linksUrl;
          }
        }
      } catch {
        target = `${target.replace(/\/+$/, "")}?view=links`;
      }
    }
    res.setHeader("Referrer-Policy", "no-referrer");
    res.redirect(302, target);
  });
  const isSafePublicHttpUrl = (rawUrl) => {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== "http:" && u.protocol !== "https:") return false;
      const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
      if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host === "::1" || /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) || /^0\./.test(host)) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  };
  const handleMovieBoxVirtualChunkStream = async (req, res, targetUrl, fallbackUrl, isDownload, rawFilename) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Range, Content-Type, Authorization, x-api-key, X-App-Package");
    res.setHeader(
      "Access-Control-Expose-Headers",
      "Content-Length, Content-Range, Accept-Ranges, Content-Type, Content-Disposition"
    );
    if (!targetUrl || !isSafePublicHttpUrl(targetUrl)) {
      res.status(400).send("Invalid or unsupported media stream token");
      return;
    }
    let resolvedTargetUrl = targetUrl;
    if (isAllowedMlbdFileUrl(targetUrl)) {
      const refPath = String(req.query.ref || "/").trim();
      const fsl = await resolveMovieLinkBdFslDirectUrl(targetUrl, refPath);
      if (!fsl || !fsl.directUrl || fsl.isArchive && !isDownload) {
        res.status(422).json({
          ok: false,
          error: fsl?.isArchive ? "This MovieLinkBD link is a downloadable archive (.zip), not a direct playable video stream." : "Could not resolve a direct playable video stream from this MovieLinkBD link."
        });
        return;
      }
      resolvedTargetUrl = fsl.directUrl;
    }
    targetUrl = resolvedTargetUrl;
    const safeFallback = fallbackUrl && isSafePublicHttpUrl(fallbackUrl) ? fallbackUrl : "";
    const isMlbdStream = /workers\.dev|r2\.dev|fsldownload|movielinkbd|fsl\.movielink\.tv|movielink\.tv/i.test(targetUrl);
    const refererCandidates = isMlbdStream ? [
      { Referer: `${activeMovieLinkBdOrigin}/`, Origin: activeMovieLinkBdOrigin },
      { Referer: "https://movielinkbd.at/", Origin: "https://movielinkbd.at" }
    ] : [
      { Referer: "https://movie-box.co/", Origin: "https://movie-box.co" },
      { Referer: "https://themoviebox.xyz/", Origin: "https://themoviebox.xyz" },
      { Referer: "https://moviebox01.com/", Origin: "https://moviebox01.com" },
      { Referer: "https://moviebox.ph/", Origin: "https://moviebox.ph" }
    ];
    if (isCloudflareEdgeEnabled() && !/\.m3u8(\?|$)/i.test(targetUrl)) {
      const cfUrl = buildCloudflareEdgeUrl(targetUrl, {
        kind: "stream",
        referer: refererCandidates[0]?.Referer,
        download: isDownload,
        filename: rawFilename
      });
      if (cfUrl) {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-CinePulse-Edge", "REDIRECT-CF-WORKER");
        res.redirect(302, cfUrl);
        return;
      }
    }
    const rawV1ProxyFlag = String(process.env.ENABLE_V1_STREAM_PROXY ?? "").trim().toLowerCase();
    const serverStreamProxyDisabled = rawV1ProxyFlag === "false" || rawV1ProxyFlag === "0" || rawV1ProxyFlag === "off" || rawV1ProxyFlag === "no";
    if ((isDownload || serverStreamProxyDisabled) && !/\.m3u8(\?|$)/i.test(targetUrl)) {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Referrer-Policy", "no-referrer");
      res.setHeader("X-CinePulse-Edge", isDownload ? "REDIRECT-DIRECT-DOWNLOAD" : "REDIRECT-DIRECT-OFFLOAD");
      res.redirect(302, targetUrl);
      return;
    }
    if (/\.m3u8(\?|$)/i.test(targetUrl) && !isDownload) {
      try {
        let m3u8Text = "";
        let resolvedBaseUrl = targetUrl;
        for (const cand of refererCandidates) {
          try {
            const r = await fetch(targetUrl, {
              headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
                Accept: "*/*",
                ...cand
              },
              signal: AbortSignal.timeout(8e3)
            });
            if (r.ok) {
              resolvedBaseUrl = r.url || targetUrl;
              m3u8Text = await r.text();
              if (m3u8Text.includes("#EXTM3U")) break;
            }
          } catch {
          }
        }
        if (!m3u8Text || !m3u8Text.includes("#EXTM3U")) {
          res.status(502).send("Upstream HLS playlist unavailable");
          return;
        }
        const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "https").split(",")[0].trim();
        const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
        const proxyOrigin = host ? `${proto}://${host}` : "";
        const apiKeyParam = String(req.query.api_key || req.query.apiKey || "").trim();
        const keySuffix = apiKeyParam ? `&api_key=${encodeURIComponent(apiKeyParam)}` : "";
        const rewriteSegUrl = (rawLine) => {
          const abs = new URL(rawLine, resolvedBaseUrl).toString();
          if (isCloudflareEdgeEnabled() && !/\.m3u8(\?|$)/i.test(abs)) {
            const cfSeg = buildCloudflareEdgeUrl(abs, {
              kind: "stream",
              referer: refererCandidates[0]?.Referer
            });
            if (cfSeg) return cfSeg;
          }
          return `${proxyOrigin}/api/mb-stream?t=${encodeGatewayToken(abs)}${keySuffix}`;
        };
        const rewritten = m3u8Text.split(/\r?\n/).map((line) => {
          const trimmed = line.trim();
          if (!trimmed) return line;
          if (trimmed.startsWith("#")) {
            return trimmed.replace(/URI="([^"]+)"/gi, (_m, uri) => {
              try {
                return `URI="${rewriteSegUrl(uri)}"`;
              } catch {
                return `URI="${uri}"`;
              }
            });
          }
          try {
            return rewriteSegUrl(trimmed);
          } catch {
            return line;
          }
        }).join("\n");
        res.status(200);
        res.setHeader("Content-Type", "application/vnd.apple.mpegurl; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache");
        res.send(rewritten);
        return;
      } catch {
        res.status(502).send("Failed to proxy HLS playlist");
        return;
      }
    }
    const INITIAL_BURST_CHUNK_BYTES = 1024 * 1024;
    const PLAYBACK_MICRO_CHUNK_BYTES = 2 * 1024 * 1024;
    let requestedStart = 0;
    let requestedEnd = NaN;
    if (req.headers.range) {
      const m = String(req.headers.range).match(/bytes=(\d+)-(\d*)/i);
      if (m) {
        requestedStart = parseInt(m[1], 10) || 0;
        requestedEnd = m[2] ? parseInt(m[2], 10) : NaN;
      }
    }
    if (!isDownload && req.method !== "HEAD") {
      const ramHit = mbStartupChunkCache.get(targetUrl);
      if (ramHit && ramHit.expiresAt > Date.now() && ramHit.totalSize > 0) {
        if (!Number.isNaN(requestedEnd) && requestedStart < ramHit.buf.length && requestedEnd < ramHit.buf.length && requestedEnd >= requestedStart) {
          const chunk = ramHit.buf.subarray(requestedStart, requestedEnd + 1);
          res.status(206);
          res.setHeader("Content-Type", ramHit.contentType || "video/mp4");
          res.setHeader("Accept-Ranges", "bytes");
          res.setHeader("Cache-Control", "public, max-age=3600");
          res.setHeader("X-Cache", "VIRTUAL-CHUNK-RAM-HIT");
          res.setHeader("Content-Length", String(chunk.length));
          res.setHeader("Content-Range", `bytes ${requestedStart}-${requestedEnd}/${ramHit.totalSize}`);
          res.end(chunk);
          return;
        }
        if (Number.isNaN(requestedEnd) && requestedStart === 0 && ramHit.buf.length >= 131072) {
          const endIdx = ramHit.buf.length - 1;
          res.status(206);
          res.setHeader("Content-Type", ramHit.contentType || "video/mp4");
          res.setHeader("Accept-Ranges", "bytes");
          res.setHeader("Cache-Control", "public, max-age=3600");
          res.setHeader("X-Cache", "VIRTUAL-STARTUP-0MS-HIT");
          res.setHeader("Content-Length", String(ramHit.buf.length));
          res.setHeader("Content-Range", `bytes 0-${endIdx}/${ramHit.totalSize}`);
          res.end(ramHit.buf);
          return;
        }
        if (ramHit.tailBuf && requestedStart >= ramHit.tailStart && requestedStart < ramHit.tailStart + ramHit.tailBuf.length) {
          const tailOffset = requestedStart - ramHit.tailStart;
          const tailEndByte = !Number.isNaN(requestedEnd) ? Math.min(requestedEnd, ramHit.tailStart + ramHit.tailBuf.length - 1) : ramHit.tailStart + ramHit.tailBuf.length - 1;
          if (tailEndByte >= requestedStart) {
            const sliceLen = tailEndByte - requestedStart + 1;
            const chunk = ramHit.tailBuf.subarray(tailOffset, tailOffset + sliceLen);
            res.status(206);
            res.setHeader("Content-Type", ramHit.contentType || "video/mp4");
            res.setHeader("Accept-Ranges", "bytes");
            res.setHeader("Cache-Control", "public, max-age=3600");
            res.setHeader("X-Cache", "VIRTUAL-TAIL-MOOV-0MS-HIT");
            res.setHeader("Content-Length", String(chunk.length));
            res.setHeader("Content-Range", `bytes ${requestedStart}-${tailEndByte}/${ramHit.totalSize}`);
            res.end(chunk);
            return;
          }
        }
      }
    }
    const forwardHeaders = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Accept: "*/*"
    };
    const chunkCap = requestedStart === 0 ? INITIAL_BURST_CHUNK_BYTES : PLAYBACK_MICRO_CHUNK_BYTES;
    if (req.method === "HEAD") {
      if (req.headers.range) {
        forwardHeaders.Range = String(req.headers.range);
      }
    } else if (req.headers.range && !isDownload) {
      const cappedEnd = !Number.isNaN(requestedEnd) && requestedEnd >= requestedStart ? requestedEnd : requestedStart + chunkCap - 1;
      forwardHeaders.Range = `bytes=${requestedStart}-${cappedEnd}`;
    } else if (!req.headers.range && !isDownload) {
      forwardHeaders.Range = `bytes=0-${chunkCap - 1}`;
    } else if (req.headers.range) {
      forwardHeaders.Range = String(req.headers.range);
    }
    try {
      let upstream = null;
      for (let attempt = 0; attempt < refererCandidates.length; attempt++) {
        try {
          const candidateRes = await openMovieBoxCdnStream(
            targetUrl,
            req.method === "HEAD" ? "HEAD" : "GET",
            { ...forwardHeaders, ...refererCandidates[attempt] },
            5500
          );
          if (candidateRes.statusCode === 200 || candidateRes.statusCode === 206) {
            upstream = candidateRes;
            break;
          }
          candidateRes.resume();
          upstream = candidateRes;
        } catch (fetchErr) {
          if (attempt === refererCandidates.length - 1) throw fetchErr;
        }
      }
      if ((!upstream || upstream.statusCode !== 200 && upstream.statusCode !== 206) && safeFallback) {
        try {
          const fbHeaders = {
            "User-Agent": forwardHeaders["User-Agent"],
            Referer: "https://movie-box.co/",
            Origin: "https://movie-box.co",
            Accept: "*/*"
          };
          if (forwardHeaders.Range) fbHeaders.Range = forwardHeaders.Range;
          const fbRes = await openMovieBoxCdnStream(
            safeFallback,
            req.method === "HEAD" ? "HEAD" : "GET",
            fbHeaders,
            7e3
          );
          if (fbRes.statusCode === 200 || fbRes.statusCode === 206) {
            upstream = fbRes;
          } else {
            fbRes.resume();
          }
        } catch {
        }
      }
      if (!upstream || upstream.statusCode !== 200 && upstream.statusCode !== 206) {
        res.status(upstream?.statusCode || 502).send(`Upstream media CDN returned ${upstream?.statusCode || 502}`);
        return;
      }
      res.on("close", () => {
        if (!res.writableEnded && upstream) {
          upstream.destroy();
        }
      });
      const rawContentType = String(upstream.headers["content-type"] || "video/mp4");
      if (!isDownload && /text\/html|application\/xhtml/i.test(rawContentType)) {
        upstream.destroy();
        res.status(422).json({
          ok: false,
          error: "Upstream returned an HTML page instead of a playable video stream."
        });
        return;
      }
      const isMkvStream = /matroska|octet-stream/i.test(rawContentType) || /\.mkv(\?|$)/i.test(targetUrl);
      const contentType = !isDownload && isMkvStream ? "video/webm" : rawContentType;
      const contentRange = String(upstream.headers["content-range"] || "");
      const contentLength = upstream.headers["content-length"];
      res.status(upstream.statusCode || (req.headers.range ? 206 : 200));
      res.setHeader("Content-Type", contentType);
      res.setHeader("Accept-Ranges", String(upstream.headers["accept-ranges"] || "bytes"));
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.setHeader("X-Cache", "VIRTUAL-CHUNK-STREAM");
      if (contentLength) {
        res.setHeader("Content-Length", String(contentLength));
      }
      if (contentRange) {
        res.setHeader("Content-Range", contentRange);
      }
      if (isDownload) {
        const dlExt = isMkvStream ? ".mkv" : ".mp4";
        const dlFile = /\.(mp4|mkv)$/i.test(rawFilename) ? rawFilename : `${rawFilename}${dlExt}`;
        res.setHeader("Content-Disposition", `attachment; filename="${dlFile}"`);
      }
      if (req.method === "HEAD") {
        upstream.resume();
        res.end();
        return;
      }
      const HEADER_CACHE_BYTES = 192 * 1024;
      const shouldCacheStartupChunk = !isDownload && requestedStart === 0 && upstream.statusCode === 206 && !mbStartupChunkCache.has(targetUrl);
      const totalMatch = contentRange.match(/\/(\d+)$/);
      const parsedTotalSize = totalMatch ? parseInt(totalMatch[1], 10) : 0;
      const collectedChunks = [];
      let collectedLen = 0;
      if (shouldCacheStartupChunk && parsedTotalSize > 0) {
        upstream.on("data", (chunk) => {
          if (collectedLen < HEADER_CACHE_BYTES) {
            const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            const needed = HEADER_CACHE_BYTES - collectedLen;
            const slice = b.length > needed ? b.subarray(0, needed) : b;
            collectedChunks.push(slice);
            collectedLen += slice.length;
          }
        });
        upstream.on("end", () => {
          if (collectedLen > 32768 && !mbStartupChunkCache.has(targetUrl)) {
            pruneCacheMap(mbStartupChunkCache, 3);
            mbStartupChunkCache.set(targetUrl, {
              buf: Buffer.concat(collectedChunks),
              tailStart: parsedTotalSize,
              tailBuf: null,
              totalSize: parsedTotalSize,
              contentType,
              expiresAt: Date.now() + 9e4
            });
          }
        });
      }
      upstream.on("error", () => {
        if (!res.headersSent) res.status(502).end();
        else res.end();
      });
      upstream.pipe(res);
    } catch {
      if (!res.headersSent) {
        res.status(502).send("CinePulse stream connection interrupted");
      } else {
        res.end();
      }
    }
  };
  app.get(["/api/mb-stream", "/api/mb-stream.mp4"], async (req, res) => {
    const token = String(req.query.t || "").trim();
    const fbToken = String(req.query.fb || "").trim();
    const isDownload = String(req.query.dl || "0") === "1";
    const rawFilename = String(req.query.name || req.query.fn || "CinePulse-HD.mp4").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
    const targetUrl = decodeGatewayToken(token);
    const fallbackUrl = fbToken ? decodeGatewayToken(fbToken) : "";
    await handleMovieBoxVirtualChunkStream(
      req,
      res,
      targetUrl,
      fallbackUrl,
      isDownload,
      rawFilename
    );
  });
  app.get("/api/mb-resolve-ep", async (req, res) => {
    let subjectId = String(req.query.subjectId || "").trim();
    let detailPath = String(req.query.detailPath || "").trim();
    if (subjectId === "9162827393101350104") {
      subjectId = "7459884463091499088";
      detailPath = "black-clover-english-4Q7h8lHl4T8";
    }
    const parsedResolveSe = parseInt(String(req.query.se ?? "1"), 10);
    const parsedResolveEp = parseInt(String(req.query.ep ?? "1"), 10);
    const se = Number.isNaN(parsedResolveSe) ? 1 : Math.max(0, parsedResolveSe);
    const ep = Number.isNaN(parsedResolveEp) ? 1 : Math.max(0, parsedResolveEp);
    const title = String(req.query.title || detailPath || "Episode").trim();
    const lang = String(req.query.lang || "Original Audio").trim();
    if (!subjectId || !detailPath) {
      res.json({ ok: false, sources: [], buttons: [] });
      return;
    }
    try {
      let playRes = await fetchMovieBoxPlayStreams(subjectId, detailPath, se, ep, title, lang, "");
      if (playRes.sources.length === 0 && se === 0 && ep === 0) {
        const fbEp1 = await fetchMovieBoxPlayStreams(subjectId, detailPath, 1, 1, title, lang, "");
        if (fbEp1.sources.length > 0) {
          playRes = fbEp1;
        }
      }
      res.json({
        ok: true,
        sources: playRes.sources,
        buttons: playRes.buttons
      });
    } catch {
      res.json({ ok: false, sources: [], buttons: [] });
    }
  });
  app.get(["/api/mb-ep-stream", "/api/mb-ep-stream.mp4"], async (req, res) => {
    let subjectId = String(req.query.subjectId || "").trim();
    let detailPath = String(req.query.detailPath || "").trim();
    if (subjectId === "9162827393101350104") {
      subjectId = "7459884463091499088";
      detailPath = "black-clover-english-4Q7h8lHl4T8";
    }
    const parsedSe = parseInt(String(req.query.se ?? "1"), 10);
    const parsedEp = parseInt(String(req.query.ep ?? "1"), 10);
    const se = Number.isNaN(parsedSe) ? 1 : Math.max(0, parsedSe);
    const ep = Number.isNaN(parsedEp) ? 1 : Math.max(0, parsedEp);
    const preferredQuality = parseInt(String(req.query.q || "480"), 10) || 480;
    const isDownload = String(req.query.dl || "0") === "1";
    const fbToken = String(req.query.fb || "").trim();
    const fallbackUrl = fbToken ? decodeGatewayToken(fbToken) : "";
    if (!subjectId || !detailPath) {
      res.status(400).send("Missing subjectId or detailPath");
      return;
    }
    try {
      const altSe = se === 0 ? 1 : 0;
      const altEp = ep === 0 ? 1 : 0;
      const nowMs = Date.now();
      const cachedPrimary = mbPlayStreamCache.get(`${subjectId}::s${se}::e${ep}`) || mbPlayStreamCache.get(`${subjectId}::${se}::${ep}`);
      const cachedAlt = se === 0 && ep === 0 || se === 1 && ep === 1 ? mbPlayStreamCache.get(`${subjectId}::s${altSe}::e${altEp}`) || mbPlayStreamCache.get(`${subjectId}::${altSe}::${altEp}`) : void 0;
      let sources = [];
      if (cachedPrimary && cachedPrimary.expiresAt > nowMs && cachedPrimary.sources.length > 0) {
        sources = cachedPrimary.sources;
      } else if (se === 0 && ep === 0 && cachedAlt && cachedAlt.expiresAt > nowMs && cachedAlt.sources.length > 0) {
        sources = cachedAlt.sources;
      } else {
        const resMain = await fetchMovieBoxPlayStreams(
          subjectId,
          detailPath,
          se,
          ep,
          detailPath,
          "English / Original",
          fallbackUrl
        );
        sources = resMain.sources;
        if (sources.length === 0 && se === 0 && ep === 0) {
          const resAlt = await fetchMovieBoxPlayStreams(
            subjectId,
            detailPath,
            altSe,
            altEp,
            detailPath,
            "English / Original",
            fallbackUrl
          );
          sources = resAlt.sources;
        }
      }
      if (!sources.length) {
        if (fallbackUrl) {
          await handleMovieBoxVirtualChunkStream(
            req,
            res,
            fallbackUrl,
            "",
            isDownload,
            `${detailPath}.mp4`
          );
          return;
        }
        res.status(404).send("No MovieBox streams found for this episode");
        return;
      }
      const chosen = sources.find((s) => s.quality === preferredQuality) || (preferredQuality <= 480 ? sources.find((s) => s.quality === 480 || s.quality === 360) : void 0) || sources.find((s) => s.quality === 480) || sources.find((s) => s.quality === 360) || sources.find((s) => s.quality === 720) || sources[0];
      let streamRouteUrl = isDownload && chosen.downloadUrl ? chosen.downloadUrl : chosen.url;
      try {
        if (streamRouteUrl.startsWith("/_s/v.mp4")) {
          const parsedCloak = new URL(streamRouteUrl, "http://localhost");
          const uncloaked = decodeCloakToken(parsedCloak.searchParams.get("k") || "");
          if (uncloaked) streamRouteUrl = uncloaked;
        }
        const parsedRoute = new URL(streamRouteUrl, "http://localhost");
        const tParam = parsedRoute.searchParams.get("t") || "";
        const fbParam = parsedRoute.searchParams.get("fb") || fbToken;
        const fnParam = parsedRoute.searchParams.get("name") || `${detailPath}-${chosen.quality}p.mp4`;
        const decodedCdnUrl = tParam ? decodeGatewayToken(tParam) : "";
        const decodedFbUrl = fbParam ? decodeGatewayToken(fbParam) : fallbackUrl;
        if (decodedCdnUrl && decodedCdnUrl.startsWith("http")) {
          await handleMovieBoxVirtualChunkStream(
            req,
            res,
            decodedCdnUrl,
            decodedFbUrl,
            isDownload,
            fnParam
          );
          return;
        }
      } catch {
      }
      res.redirect(302, streamRouteUrl);
    } catch {
      if (fallbackUrl) {
        await handleMovieBoxVirtualChunkStream(
          req,
          res,
          fallbackUrl,
          "",
          isDownload,
          `${detailPath}.mp4`
        );
        return;
      }
      res.status(502).send("Failed to resolve MovieBox episode stream");
    }
  });
  app.get("/api/mb-captions", async (req, res) => {
    const rawPath = String(req.query.path || "").trim();
    let subjectId = String(req.query.subjectId || req.query.id || "").trim();
    let detailPath = String(req.query.detailPath || req.query.slug || "").trim();
    if (rawPath.startsWith("/mb/")) {
      const parts = rawPath.replace(/^\/mb\//, "").split("/").filter(Boolean);
      if (!subjectId && parts[0]) subjectId = parts[0];
      if (!detailPath && parts[1]) detailPath = parts[1];
    }
    if (subjectId === "9162827393101350104") {
      subjectId = "7459884463091499088";
      detailPath = "black-clover-english-4Q7h8lHl4T8";
    }
    const se = Math.max(0, parseInt(String(req.query.se || req.query.season || "0"), 10) || 0);
    const ep = Math.max(0, parseInt(String(req.query.ep || req.query.episode || "0"), 10) || 0);
    const streamId = String(req.query.streamId || "").trim();
    if (!subjectId) {
      res.json({ ok: false, captions: [] });
      return;
    }
    try {
      const captions = await fetchMovieBoxOfficialCaptions(
        subjectId,
        detailPath || "movie",
        se,
        ep,
        streamId
      );
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.json({
        ok: true,
        subjectId,
        detailPath: detailPath || "movie",
        season: se,
        episode: ep,
        totalCaptions: captions.length,
        captions
      });
    } catch {
      res.json({ ok: false, captions: [] });
    }
  });
  app.get("/api/mb-subtitle-srt", async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Expose-Headers", "Content-Length, Content-Type");
    const tokenParam = String(req.query.t || "").trim();
    const wantVtt = String(req.query.format || "").trim().toLowerCase() === "vtt";
    const rawUrl = tokenParam ? decodeGatewayToken(tokenParam) : String(req.query.url || "").trim();
    if (!rawUrl || !isSafePublicHttpUrl(rawUrl)) {
      res.status(400).send("");
      return;
    }
    const formatSubOutput = (rawText) => {
      if (!wantVtt) {
        return { contentType: "text/plain; charset=utf-8", body: rawText };
      }
      const trimmed = rawText.replace(/^\uFEFF/, "").trim();
      if (/^WEBVTT/i.test(trimmed)) {
        return { contentType: "text/vtt; charset=utf-8", body: trimmed };
      }
      const vttBody = "WEBVTT\n\n" + trimmed.replace(/\r\n/g, "\n").replace(/(\d{2}:\d{2}:\d{2}),(\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2 --> $3.$4");
      return { contentType: "text/vtt; charset=utf-8", body: vttBody };
    };
    const cached = mbSrtTextCache.get(rawUrl);
    if (cached && cached.expiresAt > Date.now()) {
      const out = formatSubOutput(cached.text);
      res.setHeader("Content-Type", out.contentType);
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.send(out.body);
      return;
    }
    try {
      const r = await fetch(rawUrl, {
        headers: {
          Accept: "*/*",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Referer: "https://movie-box.co/"
        },
        signal: AbortSignal.timeout(5e3)
      });
      if (!r.ok) {
        res.status(r.status).send("");
        return;
      }
      const text = await r.text();
      if (text && text.includes("-->")) {
        pruneCacheMap(mbSrtTextCache, 20);
        mbSrtTextCache.set(rawUrl, { text, expiresAt: Date.now() + 20 * 6e4 });
      }
      const out = formatSubOutput(text);
      res.setHeader("Content-Type", out.contentType);
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.send(out.body);
    } catch {
      res.status(502).send("");
    }
  });
  const apiKeyStore = new ZeroBloatApiKeyStore(__dirname);
  await apiKeyStore.init();
  activeApiKeyStore = apiKeyStore;
  let telegramBotRef = null;
  const unifiedV1 = mountUnifiedApiV1AndAdmin(app, apiKeyStore, {
    getActiveMlbdOrigin: () => activeMovieLinkBdOrigin,
    discoverMlbdOrigin: (force = false) => discoverActiveMovieLinkBdOrigin(force),
    fetchMlbdCatalog: (category, page, search) => fetchMovieLinkBdCatalog(category, page, search),
    fetchMlbdFilter: (params) => fetchMovieLinkBdFilter(params),
    fetchMlbdDetail: async (rawPath, _titleHint) => {
      try {
        const { html, finalOrigin } = await fetchFromMirrors(rawPath, "node-mlbd");
        if (finalOrigin && /movielinkbd\.[a-z]{2,}/i.test(finalOrigin)) {
          activeMovieLinkBdOrigin = finalOrigin;
          SERVER_NODES[1].origin = finalOrigin;
        }
        const parsed = parseMovieDetail(html, rawPath, finalOrigin || activeMovieLinkBdOrigin);
        if (parsed) return parsed;
      } catch {
      }
      return null;
    },
    resolveMlbdDirectStreams: (sources, refererPath) => resolveMovieLinkBdEpisodeDirectSources(sources, refererPath),
    fetchMbCatalog: (category, page, search) => fetchMovieBoxCatalog(category, page, search),
    fetchMbDetail: async (mbPath) => {
      const cached = findCachedDetailByPathOrTitle(mbPath, "");
      if (cached) return cached;
      const det = await fetchMovieBoxDetail(mbPath);
      storeDetailInCaches(mbPath, det, Date.now() + 12 * 6e4);
      return det;
    },
    fetchMbPlayStreams: (subjectId, detailPath, se, ep, title, lang, _cookieHeader) => fetchMovieBoxPlayStreams(subjectId, detailPath, se, ep, title, lang, ""),
    resolveImdbId: (title, year, isSeries) => resolveImdbIdForTitle(title, year, isSeries),
    resolveTmdbId: (imdbId, isSeries) => resolveTmdbIdFromImdb(imdbId, isSeries),
    buildEmbedBackups: (imdbId, se, ep, title, lang) => buildEmbedBackupSources(imdbId, se, ep, title, lang),
    buildAdFreeEmbeds: (imdbId, tmdbId, se, ep) => buildAdFreeIframeEmbeds(imdbId, tmdbId, se, ep),
    normalizeCards: (items) => normalizeMovieCardList(items),
    encodeGatewayUrl: (rawUrl) => encodeGatewayToken(rawUrl),
    prewarmStreamUrl: (rawUrl) => prewarmMovieBoxStartupChunk(rawUrl),
    decodeGatewayUrl: (maybeProxiedUrl) => {
      try {
        if (!maybeProxiedUrl || /^https?:\/\//i.test(maybeProxiedUrl)) return maybeProxiedUrl;
        const parsed = new URL(maybeProxiedUrl, "http://localhost");
        const tok = parsed.searchParams.get("t") || "";
        if (tok) {
          const decoded = decodeGatewayToken(tok);
          if (decoded && /^https?:\/\//i.test(decoded)) return decoded;
        }
        const fb = parsed.searchParams.get("fb") || "";
        if (fb) {
          const decodedFb = decodeGatewayToken(fb);
          if (decodedFb && /^https?:\/\//i.test(decodedFb)) return decodedFb;
        }
      } catch {
      }
      return "";
    },
    getTelegramBotStatus: () => telegramBotRef ? telegramBotRef.getStatus() : {},
    syncTelegramWebhook: () => telegramBotRef ? telegramBotRef.syncWebhook() : Promise.resolve({ ok: false, mode: "disabled", detail: "Telegram bot not initialized" })
  });
  telegramBotRef = attachTelegramAdminBot(app, apiKeyStore, {
    getLiveHealthSummary: unifiedV1.getLiveHealthSummary
  });
  const iosHlsSessions = /* @__PURE__ */ new Map();
  const cleanupIosHlsSession = (hash) => {
    const sess = iosHlsSessions.get(hash);
    if (!sess) return;
    iosHlsSessions.delete(hash);
    try {
      sess.abortController.abort();
    } catch {
    }
    try {
      if (sess.proc && !sess.proc.killed) {
        sess.proc.kill("SIGKILL");
      }
    } catch {
    }
    try {
      fs2.rmSync(sess.dir, { recursive: true, force: true });
    } catch {
    }
  };
  if (!process.env.VERCEL) {
    setInterval(() => {
      const now = Date.now();
      for (const [hash, sess] of iosHlsSessions.entries()) {
        if (now - sess.lastAccess > 12e4) {
          cleanupIosHlsSession(hash);
        }
      }
    }, 3e4).unref();
  }
  const ensureIosHlsSession = async (targetUrl) => {
    const hash = crypto5.createHash("sha1").update(targetUrl).digest("hex").slice(0, 16);
    const existing = iosHlsSessions.get(hash);
    if (existing && fs2.existsSync(path2.join(existing.dir, "index.m3u8"))) {
      existing.lastAccess = Date.now();
      return existing;
    }
    if (existing) {
      cleanupIosHlsSession(hash);
    }
    if (iosHlsSessions.size >= 2) {
      const oldest = Array.from(iosHlsSessions.values()).sort(
        (a, b) => a.lastAccess - b.lastAccess
      )[0];
      if (oldest) cleanupIosHlsSession(oldest.hash);
    }
    const dir = path2.join("/tmp", `cp-hls-${hash}`);
    fs2.rmSync(dir, { recursive: true, force: true });
    fs2.mkdirSync(dir, { recursive: true });
    const abortController = new AbortController();
    const session = {
      hash,
      dir,
      targetUrl,
      proc: null,
      abortController,
      lastAccess: Date.now(),
      finished: false
    };
    iosHlsSessions.set(hash, session);
    const upstreamRes = await fetch(targetUrl, {
      signal: abortController.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"
      }
    });
    if (!upstreamRes.ok || !upstreamRes.body) {
      cleanupIosHlsSession(hash);
      throw new Error(`Upstream stream HTTP ${upstreamRes.status}`);
    }
    const ff = spawn(FFMPEG_BIN, [
      "-hide_banner",
      "-loglevel",
      "error",
      "-fflags",
      "+nobuffer+genpts",
      "-probesize",
      "131072",
      "-analyzeduration",
      "100000",
      "-f",
      "matroska",
      "-i",
      "pipe:0",
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-ac",
      "2",
      "-b:a",
      "128k",
      "-af",
      "volume=enable='between(t,0,13.5)':volume=0",
      "-bsf:v",
      "h264_mp4toannexb",
      "-f",
      "hls",
      "-hls_playlist_type",
      "event",
      "-hls_time",
      "2",
      "-hls_list_size",
      "0",
      "-hls_flags",
      "independent_segments+temp_file",
      "-hls_segment_filename",
      path2.join(dir, "seg_%04d.ts"),
      path2.join(dir, "index.m3u8")
    ]);
    session.proc = ff;
    ff.on("exit", () => {
      session.finished = true;
    });
    ff.stdin.on("error", () => {
    });
    const reader = upstreamRes.body.getReader();
    (async () => {
      let bytesTransferred = 0;
      const BURST_BYTES = 24 * 1024 * 1024;
      try {
        while (true) {
          if (Date.now() - session.lastAccess > 12e4) {
            cleanupIosHlsSession(hash);
            break;
          }
          const { done, value } = await reader.read();
          if (done) {
            ff.stdin.end();
            break;
          }
          bytesTransferred += value.byteLength;
          if (!ff.stdin.write(Buffer.from(value))) {
            await new Promise((resolve) => ff.stdin.once("drain", () => resolve()));
          }
          if (bytesTransferred > BURST_BYTES) {
            await new Promise((r) => setTimeout(r, 25));
          }
        }
      } catch {
        try {
          ff.stdin.end();
        } catch {
        }
      }
    })();
    const startWait = Date.now();
    while (Date.now() - startWait < 4500) {
      const m3u8Path = path2.join(dir, "index.m3u8");
      const seg1Path = path2.join(dir, "seg_0001.ts");
      const seg0Path = path2.join(dir, "seg_0000.ts");
      if (fs2.existsSync(m3u8Path) && (fs2.existsSync(seg1Path) || fs2.existsSync(seg0Path) && Date.now() - startWait > 1400)) {
        return session;
      }
      await new Promise((r) => setTimeout(r, 45));
    }
    return session;
  };
  app.options("/api/ios-hls/:token/:file", (_req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.status(204).end();
  });
  app.get("/api/ios-hls/:token/:file", async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    const token = String(req.params.token || "").trim();
    const file = String(req.params.file || "").trim();
    const targetUrl = decodeGatewayToken(token);
    if (!targetUrl || !targetUrl.startsWith("http")) {
      res.status(400).send("Invalid stream token");
      return;
    }
    try {
      if (file === "index.m3u8") {
        const session = await ensureIosHlsSession(targetUrl);
        session.lastAccess = Date.now();
        const m3u8Path = path2.join(session.dir, "index.m3u8");
        if (!fs2.existsSync(m3u8Path)) {
          res.status(503).send("HLS playlist initializing");
          return;
        }
        res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        res.send(fs2.readFileSync(m3u8Path, "utf8"));
        return;
      }
      if (/^seg_\d+\.ts$/.test(file)) {
        const hash = crypto5.createHash("sha1").update(targetUrl).digest("hex").slice(0, 16);
        let session = iosHlsSessions.get(hash);
        if (!session) {
          session = await ensureIosHlsSession(targetUrl);
        }
        session.lastAccess = Date.now();
        const segPath = path2.join(session.dir, file);
        const waitStart = Date.now();
        while (!fs2.existsSync(segPath) && Date.now() - waitStart < 3500) {
          await new Promise((r) => setTimeout(r, 50));
        }
        if (!fs2.existsSync(segPath)) {
          res.status(404).send("Segment not ready");
          return;
        }
        res.setHeader("Content-Type", "video/mp2t");
        res.setHeader("Cache-Control", "public, max-age=600");
        fs2.createReadStream(segPath).pipe(res);
        return;
      }
      res.status(404).send("Not found");
    } catch (err) {
      console.error("iOS HLS stream error:", err);
      res.status(502).send("Stream transcode failed");
    }
  });
  const mkvSubExtractCache = /* @__PURE__ */ new Map();
  app.get("/api/subtitles/extract", async (req, res) => {
    const streamUrl = String(req.query.url || "").trim();
    const startSec = Math.max(0, Number(req.query.startSec || 0) || 0);
    const windowMode = String(req.query.mode || "probe").trim();
    if (!streamUrl || !streamUrl.startsWith("http")) {
      res.json({ ok: false, srt: "" });
      return;
    }
    const cacheKey = `${streamUrl}::${windowMode}::${Math.floor(startSec / 300)}`;
    const cached = mkvSubExtractCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ ok: true, srt: cached.srt, cached: true });
      return;
    }
    try {
      let extractedSrt = "";
      if (windowMode === "window" && startSec > 0) {
        extractedSrt = await new Promise((resolve) => {
          const chunks = [];
          const ff = spawn(FFMPEG_BIN, [
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            String(startSec),
            "-t",
            "720",
            "-i",
            streamUrl,
            "-vn",
            "-an",
            "-map",
            "0:s:0?",
            "-c:s",
            "srt",
            "-f",
            "srt",
            "pipe:1"
          ]);
          const killTimer = setTimeout(() => {
            try {
              ff.kill("SIGKILL");
            } catch {
            }
            resolve(Buffer.concat(chunks).toString("utf8"));
          }, 5200);
          ff.stdout.on("data", (chunk) => chunks.push(chunk));
          ff.on("close", () => {
            clearTimeout(killTimer);
            resolve(Buffer.concat(chunks).toString("utf8"));
          });
          ff.on("error", () => {
            clearTimeout(killTimer);
            resolve("");
          });
        });
      } else {
        const controller = new AbortController();
        const fetchTimer = setTimeout(() => controller.abort(), 4200);
        const upstream = await fetch(streamUrl, {
          signal: controller.signal,
          headers: {
            Range: "bytes=0-5767167",
            "User-Agent": "Mozilla/5.0"
          }
        }).finally(() => clearTimeout(fetchTimer));
        if (upstream.ok && upstream.body) {
          const arrayBuf = await upstream.arrayBuffer();
          const inputBuf = Buffer.from(arrayBuf);
          extractedSrt = await new Promise((resolve) => {
            const outChunks = [];
            const ff = spawn(FFMPEG_BIN, [
              "-hide_banner",
              "-loglevel",
              "error",
              "-i",
              "pipe:0",
              "-vn",
              "-an",
              "-map",
              "0:s:0?",
              "-c:s",
              "srt",
              "-f",
              "srt",
              "pipe:1"
            ]);
            const killTimer = setTimeout(() => {
              try {
                ff.kill("SIGKILL");
              } catch {
              }
              resolve(Buffer.concat(outChunks).toString("utf8"));
            }, 2500);
            ff.stdout.on("data", (chunk) => outChunks.push(chunk));
            ff.stdin.on("error", () => {
            });
            ff.on("close", () => {
              clearTimeout(killTimer);
              resolve(Buffer.concat(outChunks).toString("utf8"));
            });
            ff.on("error", () => {
              clearTimeout(killTimer);
              resolve("");
            });
            ff.stdin.end(inputBuf);
          });
        }
      }
      if (extractedSrt && extractedSrt.includes("-->")) {
        pruneCacheMap(mkvSubExtractCache, 80);
        mkvSubExtractCache.set(cacheKey, {
          srt: extractedSrt,
          expiresAt: Date.now() + 30 * 6e4
        });
        res.json({ ok: true, srt: extractedSrt });
        return;
      }
    } catch {
    }
    res.json({ ok: false, srt: "" });
  });
  app.get("/api/requests", (_req, res) => {
    res.json({ ok: true, requests: movieRequestsStore });
  });
  app.post("/api/requests", (req, res) => {
    const title = sanitizeBrandText(String(req.body?.title || "").trim());
    const type = String(req.body?.type || "MOVIE").toUpperCase();
    const language = sanitizeBrandText(String(req.body?.language || "Bangla / Dual Audio").trim());
    const notes = sanitizeBrandText(String(req.body?.notes || "").trim());
    if (!title) {
      res.status(400).json({ ok: false, error: "\u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u09AE\u09C1\u09AD\u09BF \u09AC\u09BE \u09B8\u09BF\u09B0\u09BF\u099C\u09C7\u09B0 \u09A8\u09BE\u09AE \u09B2\u09BF\u0996\u09C1\u09A8" });
      return;
    }
    const item = {
      id: `req-${Date.now()}`,
      title,
      type: ["MOVIE", "SERIES", "ANIME", "BROKEN_LINK"].includes(type) ? type : "MOVIE",
      language,
      notes,
      status: "Queued",
      createdAt: Date.now()
    };
    movieRequestsStore.unshift(item);
    if (movieRequestsStore.length > 30) movieRequestsStore.pop();
    res.json({ ok: true, request: item, requests: movieRequestsStore });
  });
  const userDataDir = process.env.VERCEL ? "/tmp/cinepulse-users" : path2.join(__dirname, "data");
  const userStorePath = path2.join(userDataDir, "cinepulse-users.json");
  const usersById = /* @__PURE__ */ new Map();
  const userIdByName = /* @__PURE__ */ new Map();
  const loadUserStore = () => {
    try {
      if (!fs2.existsSync(userStorePath)) return;
      const raw = JSON.parse(fs2.readFileSync(userStorePath, "utf8"));
      if (raw && Array.isArray(raw.users)) {
        for (const u of raw.users) {
          if (u && u.userId) {
            usersById.set(String(u.userId), u);
            if (!u.isGuest && u.username) {
              userIdByName.set(String(u.username).toLowerCase(), String(u.userId));
            }
          }
        }
      }
    } catch {
    }
  };
  loadUserStore();
  let userFlushTimer = null;
  const scheduleFlushUserStore = () => {
    if (userFlushTimer) return;
    userFlushTimer = setTimeout(() => {
      userFlushTimer = null;
      try {
        if (!fs2.existsSync(userDataDir)) {
          fs2.mkdirSync(userDataDir, { recursive: true });
        }
        const allUsers = Array.from(usersById.values()).slice(-2e3);
        const tmpFile = `${userStorePath}.tmp`;
        fs2.writeFileSync(tmpFile, JSON.stringify({ users: allUsers }), "utf8");
        fs2.renameSync(tmpFile, userStorePath);
      } catch {
      }
    }, 600);
  };
  const hashUserPin = (pin, salt) => crypto5.createHmac("sha256", CINEPULSE_AES_KEY).update(`${salt}::${pin}`).digest("hex");
  const signUserToken = (userId) => {
    const payload = Buffer.from(JSON.stringify({ uid: userId, iat: Date.now() }), "utf8").toString("base64url");
    const sig = crypto5.createHmac("sha256", CINEPULSE_AES_KEY).update(payload).digest("base64url");
    return `${payload}.${sig}`;
  };
  const verifyUserToken = (token) => {
    try {
      const [payload, sig] = String(token || "").split(".");
      if (!payload || !sig) return null;
      const expected = crypto5.createHmac("sha256", CINEPULSE_AES_KEY).update(payload).digest("base64url");
      if (sig.length !== expected.length || !crypto5.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
        return null;
      }
      const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      return parsed?.uid ? String(parsed.uid) : null;
    } catch {
      return null;
    }
  };
  const setNoSharedCacheHeaders = (res) => {
    res.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Vary", "X-CP-User-Token");
  };
  app.post("/api/user/auth", (req, res) => {
    setNoSharedCacheHeaders(res);
    const mode = String(req.body?.mode || "guest").trim();
    const rawUsername = String(req.body?.username || "").trim().replace(/\s+/g, " ");
    const pin = String(req.body?.pin || "").trim();
    if (mode === "guest") {
      const uid = `u_${crypto5.randomBytes(9).toString("hex")}`;
      const shortTag = uid.slice(-4).toUpperCase();
      const profile = {
        userId: uid,
        username: `Guest-${shortTag}`,
        pinHash: "",
        salt: "",
        isGuest: true,
        watchlist: [],
        continueWatching: [],
        updatedAt: Date.now()
      };
      usersById.set(uid, profile);
      scheduleFlushUserStore();
      res.json({
        ok: true,
        user: {
          userId: profile.userId,
          username: profile.username,
          isGuest: true,
          token: signUserToken(profile.userId),
          watchlist: [],
          continueWatching: []
        }
      });
      return;
    }
    if (rawUsername.length < 2 || rawUsername.length > 24) {
      res.status(400).json({ ok: false, error: "\u0987\u0989\u099C\u09BE\u09B0\u09A8\u09C7\u09AE \u0995\u09AE\u09AA\u0995\u09CD\u09B7\u09C7 \u09E8 \u09A5\u09C7\u0995\u09C7 \u09E8\u09EA \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7" });
      return;
    }
    if (pin.length < 4 || pin.length > 24) {
      res.status(400).json({ ok: false, error: "\u09AA\u09BF\u09A8/\u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u0995\u09AE\u09AA\u0995\u09CD\u09B7\u09C7 \u09EA \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7" });
      return;
    }
    const lowerName = rawUsername.toLowerCase();
    if (mode === "register") {
      if (userIdByName.has(lowerName)) {
        res.status(409).json({ ok: false, error: "\u098F\u0987 \u0987\u0989\u099C\u09BE\u09B0\u09A8\u09C7\u09AE\u099F\u09BF \u0986\u0997\u09C7 \u09A5\u09C7\u0995\u09C7\u0987 \u09A8\u09C7\u0993\u09DF\u09BE \u0986\u099B\u09C7\u2014\u0985\u09A8\u09CD\u09AF \u09A8\u09BE\u09AE \u09A6\u09BF\u09A8 \u09AC\u09BE \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8" });
        return;
      }
      const uid = `u_${crypto5.randomBytes(9).toString("hex")}`;
      const salt = crypto5.randomBytes(8).toString("hex");
      const profile = {
        userId: uid,
        username: rawUsername,
        pinHash: hashUserPin(pin, salt),
        salt,
        isGuest: false,
        watchlist: [],
        continueWatching: [],
        updatedAt: Date.now()
      };
      usersById.set(uid, profile);
      userIdByName.set(lowerName, uid);
      scheduleFlushUserStore();
      res.json({
        ok: true,
        user: {
          userId: profile.userId,
          username: profile.username,
          isGuest: false,
          token: signUserToken(profile.userId),
          watchlist: [],
          continueWatching: []
        }
      });
      return;
    }
    if (mode === "login") {
      const existingUid = userIdByName.get(lowerName);
      const profile = existingUid ? usersById.get(existingUid) : void 0;
      if (!profile || profile.isGuest) {
        res.status(404).json({ ok: false, error: "\u098F\u0987 \u09A8\u09BE\u09AE\u09C7 \u0995\u09CB\u09A8\u09CB \u098F\u0995\u09BE\u0989\u09A8\u09CD\u099F \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF" });
        return;
      }
      if (hashUserPin(pin, profile.salt) !== profile.pinHash) {
        res.status(401).json({ ok: false, error: "\u09AA\u09BF\u09A8 \u09AC\u09BE \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09AD\u09C1\u09B2 \u09B9\u09DF\u09C7\u099B\u09C7" });
        return;
      }
      res.json({
        ok: true,
        user: {
          userId: profile.userId,
          username: profile.username,
          isGuest: false,
          token: signUserToken(profile.userId),
          watchlist: profile.watchlist || [],
          continueWatching: profile.continueWatching || []
        }
      });
      return;
    }
    res.status(400).json({ ok: false, error: "Invalid auth mode" });
  });
  app.get("/api/user/me", (req, res) => {
    setNoSharedCacheHeaders(res);
    const token = String(req.headers["x-cp-user-token"] || "").trim();
    const uid = verifyUserToken(token);
    if (!uid) {
      res.status(401).json({ ok: false, error: "Invalid session" });
      return;
    }
    let profile = usersById.get(uid);
    if (!profile) {
      profile = {
        userId: uid,
        username: `User-${uid.slice(-4).toUpperCase()}`,
        pinHash: "",
        salt: "",
        isGuest: true,
        watchlist: [],
        continueWatching: [],
        updatedAt: Date.now()
      };
      usersById.set(uid, profile);
      scheduleFlushUserStore();
    }
    res.json({
      ok: true,
      user: {
        userId: profile.userId,
        username: profile.username,
        isGuest: profile.isGuest,
        token,
        watchlist: profile.watchlist || [],
        continueWatching: profile.continueWatching || []
      }
    });
  });
  app.put("/api/user/state", (req, res) => {
    setNoSharedCacheHeaders(res);
    const token = String(req.headers["x-cp-user-token"] || "").trim();
    const uid = verifyUserToken(token);
    if (!uid) {
      res.status(401).json({ ok: false, error: "Invalid user session" });
      return;
    }
    let profile = usersById.get(uid);
    if (!profile) {
      profile = {
        userId: uid,
        username: `User-${uid.slice(-4).toUpperCase()}`,
        pinHash: "",
        salt: "",
        isGuest: true,
        watchlist: [],
        continueWatching: [],
        updatedAt: Date.now()
      };
      usersById.set(uid, profile);
    }
    if (Array.isArray(req.body?.watchlist)) {
      profile.watchlist = req.body.watchlist.slice(0, 200);
    }
    if (Array.isArray(req.body?.continueWatching)) {
      profile.continueWatching = req.body.continueWatching.slice(0, 30);
    }
    profile.updatedAt = Date.now();
    scheduleFlushUserStore();
    res.json({ ok: true, updatedAt: profile.updatedAt });
  });
  app.get("/api/notifications", (_req, res) => {
    const notifications = buildGlobalNotifications();
    res.json({
      ok: true,
      serverTime: Date.now(),
      notifications
    });
  });
  app.post("/api/notifications/broadcast", (req, res) => {
    const rawMovie = req.body?.movie;
    const category = req.body?.category === "TOP_RATED_POPULAR" ? "TOP_RATED_POPULAR" : "NEW_UPLOAD";
    if (!rawMovie || !rawMovie.title || !rawMovie.path) {
      res.status(400).json({ ok: false, error: "Invalid movie payload for broadcast" });
      return;
    }
    const normMovie = normalizeMovieCardItem(rawMovie, Date.now());
    const ratingNum = parseFloat(normMovie.rating || "9.2") || 9.2;
    const broadcastItem = {
      id: `notif-live-${Date.now()}-${normMovie.id}`,
      category,
      badgeText: category === "TOP_RATED_POPULAR" ? `\u099C\u09A8\u09AA\u09CD\u09B0\u09BF\u09DF \u09A7\u09BE\u09AE\u09BE\u0995\u09BE \u2022 \u2605 ${ratingNum.toFixed(1)}` : "\u09AE\u09BE\u09A4\u09CD\u09B0 \u0986\u09AA\u09B2\u09CB\u09A1 \u09B9\u09B2\u09CB \u{1F525}",
      headlineBn: category === "TOP_RATED_POPULAR" ? `\u09B8\u09AC\u09BE\u09B0 \u099C\u09A8\u09CD\u09AF \u09B9\u09BE\u0987-\u09B0\u09C7\u099F\u09BF\u0982 \u099C\u09A8\u09AA\u09CD\u09B0\u09BF\u09DF \u09AE\u09C1\u09AD\u09BF \u0985\u09CD\u09AF\u09BE\u09B2\u09BE\u09B0\u09CD\u099F: ${normMovie.title}` : `\u09A8\u09A4\u09C1\u09A8 \u09AE\u09C1\u09AD\u09BF \u0986\u09AA\u09B2\u09CB\u09A1 \u0985\u09CD\u09AF\u09BE\u09B2\u09BE\u09B0\u09CD\u099F (\u09B8\u09AC\u09BE\u09B0 \u099C\u09A8\u09CD\u09AF): ${normMovie.title}`,
      subtitleBn: `${normMovie.language || "Multi Audio"} \u2022 ${normMovie.quality || "1080p Full HD"} \u2022 \u09B0\u09C7\u099F\u09BF\u0982 \u2605 ${ratingNum.toFixed(1)}`,
      movie: normMovie,
      createdAt: Date.now(),
      ratingScore: ratingNum
    };
    customBroadcastNotifications.unshift(broadcastItem);
    if (customBroadcastNotifications.length > 12) {
      customBroadcastNotifications.pop();
    }
    res.json({
      ok: true,
      broadcast: broadcastItem,
      notifications: buildGlobalNotifications()
    });
  });
  app.get("/api/proxy-page", async (req, res) => {
    const rawPath = String(req.query.path || "/").trim();
    const nodeId = String(req.query.node || "").trim();
    try {
      const { html, finalOrigin } = await fetchFromMirrors(rawPath, nodeId);
      let processed = html;
      processed = processed.replace(/<script>\(function\(\)\{try\{var ua=navigator\.userAgent[\s\S]*?<\/script>/i, "").replace(/<script[^>]*id=["']mlbd-display-ads[^"']*["'][^>]*>[\s\S]*?<\/script>/gi, "").replace(/<script[^>]*id=["']mlbd-click-ads[^"']*["'][^>]*>[\s\S]*?<\/script>/gi, "").replace(/\/mlbd-adopen\.php/g, "/api/noop").replace(/MovieLinkBD/gi, "CinePulse HD").replace(/movielinkbd\.[a-z]+/gi, "CinePulse");
      const stealthBridge = `
        <base href="${finalOrigin}/" />
        <style>
          #mlbd-adfree, .mlbd-ad-slot, [data-mlbd-ad], #mlbd-install,
          header .logo, .site-logo, .telegram-join, .tg-banner, .social-links,
          a[href*="t.me"], a[href*="telegram"], .footer, footer {
            display: none !important;
          }
        </style>
        <script>
          // Mute any automatic intro sound or page audio synth
          try {
            window.Audio = function() {
              return { play: function(){ return Promise.resolve(); }, pause: function(){}, addEventListener: function(){} };
            };
            if (window.speechSynthesis) {
              window.speechSynthesis.speak = function() {};
            }
          } catch (_) {}

          document.addEventListener('click', function(e) {
            var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
            if (!a) return;
            var href = a.getAttribute('href') || '';
            if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
            try {
              var u = new URL(href, '${finalOrigin}');
              if (u.hostname.includes('movielinkbd')) {
                e.preventDefault();
                e.stopPropagation();
                window.location.href = '/api/proxy-page?path=' + encodeURIComponent(u.pathname + u.search);
              }
            } catch (_) {}
          }, true);
        </script>
      `;
      processed = processed.replace(/<head[^>]*>/i, (match) => `${match}${stealthBridge}`);
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(processed);
    } catch {
      res.status(502).send(`
        <!doctype html>
        <html>
          <body style="background:#090b10;color:#f1f5f9;font-family:sans-serif;padding:2rem;text-align:center;">
            <h3>\u09B8\u09BE\u09B0\u09CD\u09AD\u09BE\u09B0\u09C7\u09B0 \u09B8\u09BE\u09A5\u09C7 \u09B8\u0982\u09AF\u09CB\u0997 \u0995\u09B0\u09BE \u09AF\u09BE\u099A\u09CD\u099B\u09C7 \u09A8\u09BE</h3>
            <p>\u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u0985\u09CD\u09AF\u09BE\u09AA\u09C7\u09B0 \u09AE\u09C7\u0987\u09A8 \u09AD\u09BF\u0989 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u09C1\u09A8 \u0985\u09A5\u09AC\u09BE \u0985\u09A8\u09CD\u09AF Server Node \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09C1\u09A8\u0964</p>
          </body>
        </html>
      `);
    }
  });
  app.head(["/api/health", "/ping"], (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.status(200).end();
  });
  app.get(["/api/health", "/ping"], (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      ok: true,
      service: "CinePulse HD",
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: Date.now()
    });
  });
  app.all("/api/noop", (_req, res) => {
    res.status(204).end();
  });
  app.get("/db-shards/:file", (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.json({ details: {} });
  });
  app.get(["/sw.js", "/dev-sw.js"], (_req, res) => {
    res.setHeader("Content-Type", "application/javascript; charset=utf-8");
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.send(`
      self.addEventListener('install', () => {
        self.skipWaiting();
      });
      self.addEventListener('activate', (event) => {
        event.waitUntil(
          (async () => {
            try {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k)));
            } catch (_) {}
            try {
              await self.registration.unregister();
            } catch (_) {}
            try {
              await self.clients.claim();
              const windowClients = await self.clients.matchAll({ type: 'window' });
              for (const client of windowClients) {
                client.navigate(client.url);
              }
            } catch (_) {}
          })()
        );
      });
    `);
  });
  if (serverless || process.env.VERCEL) {
    app.get("*", (_req, res) => {
      res.redirect(302, "/trial");
    });
    return app;
  }
  if (process.env.NODE_ENV !== "production") {
    const vitePkg = "vite";
    const { createServer: createViteServer } = await import(vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path2.join(__dirname, "dist");
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".html") || filePath.endsWith(".json") || filePath.endsWith(".webmanifest") || filePath.endsWith("sw.js") || filePath.endsWith("registerSW.js")) {
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
          } else {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          }
        }
      })
    );
    app.get("*", (_req, res) => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
      res.sendFile(path2.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CinePulse HD Cinema Server running on http://0.0.0.0:${PORT}`);
    telegramBotRef?.start();
    setTimeout(() => {
      void discoverActiveMovieLinkBdOrigin(true).catch(() => {
      });
      void getMovieBoxBearerToken(true).catch(() => {
      });
      void fetchMovieBoxHomePayload().catch(() => {
      });
      void syncLiveCategories();
    }, 100).unref();
    setInterval(() => {
      void discoverActiveMovieLinkBdOrigin(true).catch(() => {
      });
    }, 15 * 6e4).unref();
    setInterval(syncLiveCategories, 3e5).unref();
    setInterval(() => {
      sweepExpiredCacheMap(catalogCache);
      sweepExpiredCacheMap(detailCache);
      sweepExpiredCacheMap(detailTitleCache);
      sweepExpiredCacheMap(mirrorHtmlCache);
      sweepExpiredCacheMap(mlbdFslResolveCache);
      sweepExpiredCacheMap(mbSearchCache);
      sweepExpiredCacheMap(mbPlayStreamCache);
      sweepExpiredCacheMap(mbCaptionCache);
      sweepExpiredCacheMap(mbSrtTextCache);
      sweepExpiredCacheMap(mbStartupChunkCache);
      pruneCacheMap(imdbIdCache, 120);
      pruneCacheMap(cinemetaSeasonsCache, 80);
    }, 6e4).unref();
    const hfSpaceUrl = process.env.SPACE_HOST ? `https://${String(process.env.SPACE_HOST).trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "")}` : "";
    const externalUrl = (process.env.KEEP_ALIVE_URL || process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || hfSpaceUrl || "").replace(/\/+$/, "");
    if (externalUrl && externalUrl.startsWith("http")) {
      setInterval(() => {
        fetch(`${externalUrl}/ping`, {
          headers: { "User-Agent": "CinePulse-KeepAlive/1.0" },
          signal: AbortSignal.timeout(8e3)
        }).catch(() => {
        });
      }, 8 * 60 * 1e3).unref();
    }
  });
  return app;
}
var cachedServerlessAppPromise = null;
function getServerlessApp() {
  if (!cachedServerlessAppPromise) {
    cachedServerlessAppPromise = startServer(true).catch((err) => {
      cachedServerlessAppPromise = null;
      throw err;
    });
  }
  return cachedServerlessAppPromise;
}
if (!process.env.VERCEL) {
  void startServer(false);
}

// server/vercelEntry.ts
async function handler(req, res) {
  const app = await getServerlessApp();
  return app(req, res);
}
export {
  handler as default
};
