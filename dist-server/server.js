// server.ts
import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { WebSocketServer } from "ws";

// server/gameManager.ts
import crypto from "node:crypto";

// src/game/catalog.ts
var DEFAULT_EQUIPPED = {
  avatar: "av_brush",
  frame: "fr_paper",
  banner: "bn_linen",
  bubble: "bb_classic",
  title: "tt_beginner",
  brush: "br_standard"
};
var DEFAULT_OWNED_ITEMS = Object.values(DEFAULT_EQUIPPED);
var SHOP_CATALOG = [
  // Avatars
  {
    id: "av_brush",
    slot: "avatar",
    name: "\u0631\u064A\u0634\u0629 \u0627\u0644\u0648\u0631\u0642",
    description: "\u0634\u0639\u0627\u0631 \u0627\u0644\u0645\u0631\u0633\u0645 \u0627\u0644\u0623\u0633\u0627\u0633\u064A \u0644\u0643\u0644 \u0631\u0633\u0627\u0645 \u062C\u062F\u064A\u062F.",
    price: 0,
    rarity: "\u0623\u0633\u0627\u0633\u064A",
    avatarGlyph: "brush",
    avatarBg: "#1C2434"
  },
  {
    id: "av_palette",
    slot: "avatar",
    name: "\u0644\u0648\u062D\u0629 \u0627\u0644\u0623\u0644\u0648\u0627\u0646",
    description: "\u0644\u0645\u0633\u0629 \u0641\u0646\u064A\u0629 \u063A\u0646\u064A\u0629 \u0628\u0623\u0644\u0648\u0627\u0646 \u0627\u0644\u063A\u0648\u0627\u0634 \u0627\u0644\u062F\u0627\u0641\u0626\u0629.",
    price: 60,
    rarity: "\u0645\u0645\u064A\u0632",
    avatarGlyph: "palette",
    avatarBg: "#D9482E"
  },
  {
    id: "av_feather",
    slot: "avatar",
    name: "\u0631\u064A\u0634\u0629 \u0627\u0644\u062D\u0628\u0631",
    description: "\u0644\u0623\u0635\u062D\u0627\u0628 \u0627\u0644\u062E\u0637\u0648\u0637 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0627\u0644\u0648\u0627\u062B\u0642\u0629.",
    price: 90,
    rarity: "\u0645\u0645\u064A\u0632",
    avatarGlyph: "feather",
    avatarBg: "#0E8275"
  },
  {
    id: "av_crown",
    slot: "avatar",
    name: "\u062A\u0627\u062C \u0627\u0644\u0641\u0627\u0626\u0632",
    description: "\u0631\u0645\u0632 \u0635\u062F\u0627\u0631\u0629 \u0644\u0648\u062D\u0629 \u0627\u0644\u0646\u0642\u0627\u0637.",
    price: 180,
    rarity: "\u0646\u0627\u062F\u0631",
    avatarGlyph: "crown",
    avatarBg: "#B47612"
  },
  {
    id: "av_star",
    slot: "avatar",
    name: "\u0646\u062C\u0645\u0629 \u0627\u0644\u0644\u064A\u0644",
    description: "\u0644\u0644\u0645\u0628\u062F\u0639\u064A\u0646 \u0623\u0635\u062D\u0627\u0628 \u0627\u0644\u062E\u064A\u0627\u0644 \u0627\u0644\u0648\u0627\u0633\u0639.",
    price: 140,
    rarity: "\u0646\u0627\u062F\u0631",
    avatarGlyph: "compass",
    avatarBg: "#273A5E"
  },
  {
    id: "av_flame",
    slot: "avatar",
    name: "\u0634\u0631\u0627\u0631\u0629 \u0627\u0644\u062A\u062E\u0645\u064A\u0646",
    description: "\u0644\u0623\u0633\u0631\u0639 \u0645\u0646 \u064A\u0644\u062A\u0642\u0637 \u0627\u0644\u0643\u0644\u0645\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629.",
    price: 220,
    rarity: "\u0623\u0633\u0637\u0648\u0631\u064A",
    avatarGlyph: "zap",
    avatarBg: "#8E2F42"
  },
  // Frames
  {
    id: "fr_paper",
    slot: "frame",
    name: "\u0625\u0637\u0627\u0631 \u0648\u0631\u0642\u064A",
    description: "\u062D\u0627\u0641\u0629 \u0628\u0633\u064A\u0637\u0629 \u0628\u0644\u0648\u0646 \u0627\u0644\u0648\u0631\u0642 \u0627\u0644\u0637\u0628\u064A\u0639\u064A.",
    price: 0,
    rarity: "\u0623\u0633\u0627\u0633\u064A",
    ringColor: "#D9D0BE",
    borderClass: "ring-2 ring-[#D9D0BE]"
  },
  {
    id: "fr_coral",
    slot: "frame",
    name: "\u0645\u0631\u062C\u0627\u0646 \u062F\u0627\u0641\u0626",
    description: "\u0625\u0637\u0627\u0631 \u062D\u064A\u0648\u064A \u0628\u0644\u0648\u0646 \u0627\u0644\u0645\u0631\u062C\u0627\u0646 \u0627\u0644\u0645\u0631\u0633\u0648\u0645.",
    price: 75,
    rarity: "\u0645\u0645\u064A\u0632",
    ringColor: "#D9482E",
    borderClass: "ring-[3px] ring-[#D9482E] ring-offset-2 ring-offset-white"
  },
  {
    id: "fr_teal",
    slot: "frame",
    name: "\u0632\u0645\u0631\u062F \u0627\u0644\u0628\u062D\u0631",
    description: "\u0625\u0637\u0627\u0631 \u0647\u0627\u062F\u0626 \u0628\u062F\u0631\u062C\u0629 \u0627\u0644\u0641\u064A\u0631\u0648\u0632 \u0627\u0644\u0639\u0645\u064A\u0642.",
    price: 95,
    rarity: "\u0645\u0645\u064A\u0632",
    ringColor: "#0E8275",
    borderClass: "ring-[3px] ring-[#0E8275] ring-offset-2 ring-offset-white"
  },
  {
    id: "fr_gold",
    slot: "frame",
    name: "\u0627\u0644\u0625\u0637\u0627\u0631 \u0627\u0644\u0630\u0647\u0628\u064A",
    description: "\u0628\u0631\u064A\u0642 \u0627\u0644\u0630\u0647\u0628 \u0627\u0644\u0645\u0639\u062A\u0651\u0642 \u0644\u0644\u0623\u0628\u0637\u0627\u0644.",
    price: 160,
    rarity: "\u0646\u0627\u062F\u0631",
    ringColor: "#C98A18",
    borderClass: "ring-[3px] ring-[#C98A18] ring-offset-2 ring-offset-[#FFF7E2]"
  },
  {
    id: "fr_royal",
    slot: "frame",
    name: "\u062D\u0628\u0631 \u0627\u0644\u0644\u064A\u0644 \u0627\u0644\u0645\u0644\u0643\u064A",
    description: "\u0625\u0637\u0627\u0631 \u0646\u0627\u062F\u0631 \u0628\u0644\u0648\u0646 \u0627\u0644\u062D\u0628\u0631 \u0627\u0644\u0646\u064A\u0644\u064A \u0627\u0644\u0639\u0645\u064A\u0642 \u0645\u0639 \u0644\u0645\u0639\u0629 \u0630\u0647\u0628\u064A\u0629.",
    price: 260,
    rarity: "\u0623\u0633\u0637\u0648\u0631\u064A",
    ringColor: "#1C2434",
    borderClass: "ring-[3px] ring-[#1C2434] ring-offset-2 ring-offset-[#F4C45A]"
  },
  // Banners (using our 3 generated bespoke gouache artworks!)
  {
    id: "bn_linen",
    slot: "banner",
    name: "\u0643\u062A\u0627\u0646 \u0627\u0644\u0645\u0631\u0633\u0645",
    description: "\u062E\u0644\u0641\u064A\u0629 \u0648\u0631\u0642 \u0627\u0644\u0643\u062A\u0627\u0646 \u0627\u0644\u062F\u0627\u0641\u0626 \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629.",
    price: 0,
    rarity: "\u0623\u0633\u0627\u0633\u064A",
    previewBg: "linear-gradient(135deg, #EFE9DC 0%, #E5DCC9 100%)"
  },
  {
    id: "bn_desert",
    slot: "banner",
    name: "\u063A\u0631\u0648\u0628 \u0627\u0644\u0635\u062D\u0631\u0627\u0621",
    description: "\u0644\u0648\u062D\u0629 \u063A\u0648\u0627\u0634 \u0644\u0643\u062B\u0628\u0627\u0646 \u0630\u0647\u0628\u064A\u0629 \u062A\u062D\u062A \u0647\u0644\u0627\u0644 \u0627\u0644\u0645\u0633\u0627\u0621.",
    price: 110,
    rarity: "\u0645\u0645\u064A\u0632",
    bannerImage: "/src/assets/images/banner_desert_dusk_1798196453851.jpg",
    previewBg: "linear-gradient(135deg, #3F4B63 0%, #D49C5E 100%)"
  },
  {
    id: "bn_coastal",
    slot: "banner",
    name: "\u0646\u0633\u064A\u0645 \u0627\u0644\u0633\u0627\u062D\u0644",
    description: "\u0644\u0648\u062D\u0629 \u063A\u0648\u0627\u0634 \u0644\u0623\u0645\u0648\u0627\u062C \u062A\u0631\u0643\u0648\u0627\u0632\u064A\u0629 \u0648\u0623\u0642\u0648\u0627\u0633 \u0628\u064A\u0636\u0627\u0621 \u0628\u0639\u064A\u062F\u0629.",
    price: 130,
    rarity: "\u0646\u0627\u062F\u0631",
    bannerImage: "/src/assets/images/banner_coastal_teal_1798196454802.jpg",
    previewBg: "linear-gradient(135deg, #BBE4E2 0%, #3E9CA3 100%)"
  },
  {
    id: "bn_starry",
    slot: "banner",
    name: "\u0633\u0645\u0627\u0621 \u0627\u0644\u062D\u0628\u0631 \u0648\u0627\u0644\u0646\u062C\u0648\u0645",
    description: "\u0644\u0648\u062D\u0629 \u063A\u0648\u0627\u0634 \u0644\u0644\u064A\u0644 \u0646\u064A\u0644\u064A \u0645\u0632\u064A\u0646 \u0628\u0627\u0644\u0646\u062C\u0648\u0645 \u0627\u0644\u0630\u0647\u0628\u064A\u0629 \u0648\u0627\u0644\u0647\u0644\u0627\u0644.",
    price: 210,
    rarity: "\u0623\u0633\u0637\u0648\u0631\u064A",
    bannerImage: "/src/assets/images/banner_starry_ink_1798196455300.jpg",
    previewBg: "linear-gradient(135deg, #101E36 0%, #2B3F60 100%)"
  },
  // Chat Bubble Styles
  {
    id: "bb_classic",
    slot: "bubble",
    name: "\u062D\u0628\u0631 \u0643\u0644\u0627\u0633\u064A\u0643\u064A",
    description: "\u0641\u0642\u0627\u0639\u0629 \u062F\u0631\u062F\u0634\u0629 \u0646\u0638\u064A\u0641\u0629 \u0628\u062E\u0644\u0641\u064A\u0629 \u0639\u0627\u062C\u064A\u0629.",
    price: 0,
    rarity: "\u0623\u0633\u0627\u0633\u064A",
    bubbleBg: "#F6F2EA",
    bubbleText: "#1C2434",
    bubbleBorder: "#DED6C6"
  },
  {
    id: "bb_coral",
    slot: "bubble",
    name: "\u0644\u0645\u0633\u0629 \u0645\u0631\u062C\u0627\u0646\u064A\u0629",
    description: "\u062E\u0644\u0641\u064A\u0629 \u0645\u0631\u062C\u0627\u0646\u064A\u0629 \u0646\u0627\u0639\u0645\u0629 \u062A\u0628\u0631\u0632 \u062A\u062E\u0645\u064A\u0646\u0627\u062A\u0643 \u0641\u064A \u0627\u0644\u062F\u0631\u062F\u0634\u0629.",
    price: 65,
    rarity: "\u0645\u0645\u064A\u0632",
    bubbleBg: "#FCEBE7",
    bubbleText: "#7D2314",
    bubbleBorder: "#EBB7AC"
  },
  {
    id: "bb_teal",
    slot: "bubble",
    name: "\u0646\u0639\u0646\u0627\u0639 \u0627\u0644\u0628\u062D\u0631",
    description: "\u0631\u0633\u0627\u0626\u0644 \u0647\u0627\u062F\u0626\u0629 \u0628\u0644\u0648\u0646 \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0641\u0627\u062A\u062D.",
    price: 80,
    rarity: "\u0645\u0645\u064A\u0632",
    bubbleBg: "#E6F4F2",
    bubbleText: "#0A554C",
    bubbleBorder: "#A9D6CF"
  },
  {
    id: "bb_amber",
    slot: "bubble",
    name: "\u0648\u0631\u0642 \u0627\u0644\u0639\u0633\u0644",
    description: "\u062F\u0631\u062C\u0629 \u0639\u0646\u0628\u0631\u064A\u0629 \u062F\u0627\u0641\u0626\u0629 \u0645\u0633\u062A\u0648\u062D\u0627\u0629 \u0645\u0646 \u0627\u0644\u0645\u062E\u0637\u0648\u0637\u0627\u062A.",
    price: 110,
    rarity: "\u0646\u0627\u062F\u0631",
    bubbleBg: "#FCF2DC",
    bubbleText: "#6F4908",
    bubbleBorder: "#E8CB8B"
  },
  {
    id: "bb_ink",
    slot: "bubble",
    name: "\u0627\u0644\u062D\u0628\u0631 \u0627\u0644\u0644\u064A\u0644\u064A",
    description: "\u0641\u0642\u0627\u0639\u0629 \u062F\u0627\u0643\u0646\u0629 \u0623\u0646\u064A\u0642\u0629 \u0628\u0643\u062A\u0627\u0628\u0629 \u0639\u0627\u062C\u064A\u0629 \u0648\u0627\u0636\u062D\u0629.",
    price: 170,
    rarity: "\u0623\u0633\u0637\u0648\u0631\u064A",
    bubbleBg: "#1C2434",
    bubbleText: "#F7F3EB",
    bubbleBorder: "#323E56"
  },
  // Titles
  {
    id: "tt_beginner",
    slot: "title",
    name: "\u0631\u0633\u0651\u0627\u0645 \u0646\u0627\u0634\u0626",
    description: "\u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0631\u062D\u0644\u0629 \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u0631\u0633\u0645.",
    price: 0,
    rarity: "\u0623\u0633\u0627\u0633\u064A"
  },
  {
    id: "tt_eagle",
    slot: "title",
    name: "\u0639\u064A\u0646 \u0627\u0644\u0635\u0642\u0631",
    description: "\u0644\u0644\u0645\u062E\u0645\u0646 \u0627\u0644\u0630\u064A \u064A\u0639\u0631\u0641 \u0627\u0644\u0631\u0633\u0645\u0629 \u0645\u0646 \u0623\u0648\u0644 \u062E\u0637.",
    price: 90,
    rarity: "\u0645\u0645\u064A\u0632"
  },
  {
    id: "tt_lines",
    slot: "title",
    name: "\u0633\u064A\u062F \u0627\u0644\u062E\u0637\u0648\u0637",
    description: "\u0644\u0642\u0628 \u064A\u0644\u064A\u0642 \u0628\u0645\u0646 \u064A\u0631\u0633\u0645 \u0628\u0648\u0636\u0648\u062D \u0648\u0623\u0646\u0627\u0642\u0629.",
    price: 120,
    rarity: "\u0645\u0645\u064A\u0632"
  },
  {
    id: "tt_fast",
    slot: "title",
    name: "\u0627\u0644\u0623\u0633\u0631\u0639 \u062A\u062E\u0645\u064A\u0646\u0627\u064B",
    description: "\u0644\u0645\u062D\u062A\u0631\u0641\u064A \u0627\u0644\u0645\u0631\u0643\u0632 \u0627\u0644\u0623\u0648\u0644.",
    price: 160,
    rarity: "\u0646\u0627\u062F\u0631"
  },
  {
    id: "tt_legend",
    slot: "title",
    name: "\u0623\u0633\u0637\u0648\u0631\u0629 \u0627\u0644\u0645\u0631\u0633\u0645",
    description: "\u0623\u0631\u0642\u0649 \u0644\u0642\u0628 \u064A\u0645\u0643\u0646 \u0627\u0645\u062A\u0644\u0627\u0643\u0647 \u0641\u064A \u0631\u064A\u0634\u0629.",
    price: 300,
    rarity: "\u0623\u0633\u0637\u0648\u0631\u064A"
  },
  // Brushes
  {
    id: "br_standard",
    slot: "brush",
    name: "\u0642\u0644\u0645 \u0642\u064A\u0627\u0633\u064A",
    description: "\u062E\u0637 \u0646\u0627\u0639\u0645 \u0648\u062B\u0627\u0628\u062A \u0644\u062C\u0645\u064A\u0639 \u0627\u0644\u0631\u0633\u0648\u0645\u0627\u062A.",
    price: 0,
    rarity: "\u0623\u0633\u0627\u0633\u064A",
    brushMode: "standard"
  },
  {
    id: "br_ink",
    slot: "brush",
    name: "\u0631\u064A\u0634\u0629 \u062E\u0637\u0627\u0637",
    description: "\u062A\u0623\u062B\u064A\u0631 \u062D\u0628\u0631 \u0643\u0644\u0627\u0633\u064A\u0643\u064A \u0628\u062D\u0648\u0627\u0641 \u0641\u0646\u064A\u0629 \u063A\u0646\u064A\u0629.",
    price: 85,
    rarity: "\u0645\u0645\u064A\u0632",
    brushMode: "ink"
  },
  {
    id: "br_chalk",
    slot: "brush",
    name: "\u0637\u0628\u0627\u0634\u064A\u0631 \u0646\u0627\u0639\u0645",
    description: "\u0645\u0644\u0645\u0633 \u062C\u0627\u0641 \u0648\u0646\u0627\u0639\u0645 \u0634\u0628\u064A\u0647 \u0628\u0644\u0648\u062D\u0627\u062A \u0627\u0644\u0628\u0627\u0633\u062A\u064A\u0644.",
    price: 120,
    rarity: "\u0646\u0627\u062F\u0631",
    brushMode: "chalk"
  },
  {
    id: "br_rainbow",
    slot: "brush",
    name: "\u0637\u064A\u0641 \u0627\u0644\u0623\u0644\u0648\u0627\u0646",
    description: "\u064A\u062A\u062F\u0631\u062C \u0627\u0644\u0644\u0648\u0646 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0623\u062B\u0646\u0627\u0621 \u062D\u0631\u0643\u0629 \u064A\u062F\u0643!",
    price: 190,
    rarity: "\u0623\u0633\u0637\u0648\u0631\u064A",
    brushMode: "rainbow"
  },
  {
    id: "br_gold",
    slot: "brush",
    name: "\u062D\u0628\u0631 \u0627\u0644\u0630\u0647\u0628",
    description: "\u062E\u0637\u0648\u0637 \u0630\u0647\u0628\u064A\u0629 \u0644\u0627\u0645\u0639\u0629 \u0645\u062E\u0635\u0635\u0629 \u0644\u0623\u0628\u0637\u0627\u0644 \u0627\u0644\u0645\u062A\u062C\u0631.",
    price: 250,
    rarity: "\u0623\u0633\u0637\u0648\u0631\u064A",
    brushMode: "gold"
  }
];
function getShopItem(id) {
  if (!id) return void 0;
  return SHOP_CATALOG.find((item) => item.id === id);
}

// src/game/rules.ts
var ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640]/g;
var NON_WORD_RE = /[^\u0621-\u064A0-9a-zA-Z\s]/g;
function normalizeArabic(input) {
  return input.trim().replace(ARABIC_DIACRITICS_RE, "").replace(/[أإآٱ]/g, "\u0627").replace(/ة/g, "\u0647").replace(/ى/g, "\u064A").replace(/ؤ/g, "\u0648").replace(/ئ/g, "\u064A").replace(NON_WORD_RE, "").replace(/\s+/g, " ").trim().toLowerCase();
}
function stripLeadingAl(word) {
  return word.split(" ").map((part) => part.length > 3 && part.startsWith("\u0627\u0644") ? part.slice(2) : part).join(" ");
}
function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}
function checkGuess(guess, target) {
  const gNorm = normalizeArabic(guess);
  const tNorm = normalizeArabic(target);
  if (!gNorm || !tNorm) return "miss";
  if (gNorm === tNorm) return "exact";
  const gStripped = stripLeadingAl(gNorm);
  const tStripped = stripLeadingAl(tNorm);
  if (gStripped === tStripped) return "exact";
  const dist = Math.min(
    levenshteinDistance(gNorm, tNorm),
    levenshteinDistance(gStripped, tStripped)
  );
  const maxLen = Math.max(gStripped.length, tStripped.length);
  const closeThreshold = maxLen <= 4 ? 1 : 2;
  if (dist > 0 && dist <= closeThreshold) {
    return "close";
  }
  return "miss";
}
function calculateGuesserPoints(rank, remainingSec, totalSec) {
  const safeRank = Math.max(1, Math.floor(rank));
  const safeTotal = Math.max(1, totalSec);
  const ratio = Math.max(0, Math.min(1, remainingSec / safeTotal));
  const rankBaseTable = {
    1: 300,
    2: 220,
    3: 160,
    4: 120,
    5: 90
  };
  const rankBase = rankBaseTable[safeRank] ?? Math.max(60, 120 - safeRank * 10);
  const timeBonus = Math.round(ratio * 100);
  return rankBase + timeBonus;
}
function calculateDrawerPoints(correctCount, totalGuessers) {
  if (correctCount <= 0) return 0;
  const perGuess = 45;
  const allBonus = totalGuessers > 0 && correctCount >= totalGuessers ? 80 : 0;
  return correctCount * perGuess + allBonus;
}
function calculateRoundCoins(params) {
  if (params.role === "guesser") {
    const r = params.rank ?? 4;
    if (r === 1) return 22;
    if (r === 2) return 15;
    if (r === 3) return 11;
    return 8;
  }
  const c = Math.max(0, params.correctCount ?? 0);
  return c > 0 ? Math.min(40, 8 + c * 6) : 0;
}
function calculateMatchFinishCoins(placement, playerCount) {
  if (playerCount <= 1) return 15;
  if (placement === 1) return 60;
  if (placement === 2) return 38;
  if (placement === 3) return 24;
  return 12;
}
function generateWordHint(word, revealIndices = []) {
  const revealed = new Set(revealIndices);
  const chars = Array.from(word);
  return chars.map((ch, idx) => {
    if (ch === " ") return "  ";
    if (revealed.has(idx)) return ch;
    return "_";
  }).join(" ");
}
function pickRevealIndices(word, maxReveal) {
  const candidateIndices = [];
  Array.from(word).forEach((ch, idx) => {
    if (ch !== " ") candidateIndices.push(idx);
  });
  if (candidateIndices.length <= 2) return [];
  const targetCount = Math.min(
    maxReveal,
    Math.max(1, Math.floor(candidateIndices.length / 2))
  );
  const chosen = [];
  const pool = [...candidateIndices];
  for (let i = 0; i < targetCount && pool.length > 0; i += 1) {
    const pick = Math.floor(Math.random() * pool.length);
    chosen.push(pool.splice(pick, 1)[0]);
  }
  return chosen;
}
var ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function generateRoomCode(length = 5) {
  let code = "";
  for (let i = 0; i < length; i += 1) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}
function validateRoomCode(code) {
  return /^[A-Z0-9]{4,8}$/.test(code.trim().toUpperCase());
}
function sanitizeNickname(raw) {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  return Array.from(cleaned).slice(0, 24).join("");
}

// src/game/words.ts
var ARABIC_WORDS = [
  // حيوانات (Animals)
  { word: "\u0642\u0637\u0629", category: "animals", difficulty: "easy" },
  { word: "\u0643\u0644\u0628", category: "animals", difficulty: "easy" },
  { word: "\u0623\u0633\u062F", category: "animals", difficulty: "easy" },
  { word: "\u0641\u064A\u0644", category: "animals", difficulty: "easy" },
  { word: "\u0632\u0631\u0627\u0641\u0629", category: "animals", difficulty: "easy" },
  { word: "\u062C\u0645\u0644", category: "animals", difficulty: "easy" },
  { word: "\u0633\u0645\u0643\u0629", category: "animals", difficulty: "easy" },
  { word: "\u0623\u0631\u0646\u0628", category: "animals", difficulty: "easy" },
  { word: "\u062D\u0635\u0627\u0646", category: "animals", difficulty: "easy" },
  { word: "\u0641\u0631\u0627\u0634\u0629", category: "animals", difficulty: "easy" },
  { word: "\u0646\u062D\u0644\u0629", category: "animals", difficulty: "easy" },
  { word: "\u0633\u0644\u062D\u0641\u0627\u0629", category: "animals", difficulty: "medium" },
  { word: "\u0628\u0637\u0631\u064A\u0642", category: "animals", difficulty: "medium" },
  { word: "\u0628\u0648\u0645\u0629", category: "animals", difficulty: "medium" },
  { word: "\u0623\u062E\u0637\u0628\u0648\u0637", category: "animals", difficulty: "medium" },
  { word: "\u062A\u0645\u0633\u0627\u062D", category: "animals", difficulty: "medium" },
  { word: "\u062F\u0648\u0644\u0641\u064A\u0646", category: "animals", difficulty: "medium" },
  { word: "\u0642\u0646\u0641\u0630", category: "animals", difficulty: "hard" },
  { word: "\u0637\u0627\u0648\u0648\u0633", category: "animals", difficulty: "hard" },
  { word: "\u0643\u0646\u063A\u0631", category: "animals", difficulty: "medium" },
  { word: "\u0628\u0627\u0646\u062F\u0627", category: "animals", difficulty: "easy" },
  { word: "\u0642\u0631\u0634", category: "animals", difficulty: "medium" },
  { word: "\u063A\u0632\u0627\u0644", category: "animals", difficulty: "medium" },
  { word: "\u0639\u0642\u0631\u0628", category: "animals", difficulty: "hard" },
  // طعام (Food)
  { word: "\u062A\u0641\u0627\u062D\u0629", category: "food", difficulty: "easy" },
  { word: "\u0645\u0648\u0632\u0629", category: "food", difficulty: "easy" },
  { word: "\u0628\u064A\u062A\u0632\u0627", category: "food", difficulty: "easy" },
  { word: "\u0628\u0631\u062C\u0631", category: "food", difficulty: "easy" },
  { word: "\u0643\u064A\u0643\u0629", category: "food", difficulty: "easy" },
  { word: "\u0628\u0637\u064A\u062E", category: "food", difficulty: "easy" },
  { word: "\u0641\u0631\u0627\u0648\u0644\u0629", category: "food", difficulty: "easy" },
  { word: "\u0642\u0647\u0648\u0629", category: "food", difficulty: "easy" },
  { word: "\u062E\u0628\u0632", category: "food", difficulty: "easy" },
  { word: "\u062C\u0628\u0646\u0629", category: "food", difficulty: "easy" },
  { word: "\u0628\u064A\u0636", category: "food", difficulty: "easy" },
  { word: "\u0628\u0637\u0627\u0637\u0627", category: "food", difficulty: "easy" },
  { word: "\u062C\u0632\u0631", category: "food", difficulty: "easy" },
  { word: "\u0641\u0644\u0641\u0644", category: "food", difficulty: "medium" },
  { word: "\u062F\u0648\u0646\u0627\u062A", category: "food", difficulty: "easy" },
  { word: "\u0634\u0627\u0648\u0631\u0645\u0627", category: "food", difficulty: "medium" },
  { word: "\u0641\u0644\u0627\u0641\u0644", category: "food", difficulty: "medium" },
  { word: "\u0643\u0646\u0627\u0641\u0629", category: "food", difficulty: "hard" },
  { word: "\u0622\u064A\u0633 \u0643\u0631\u064A\u0645", category: "food", difficulty: "easy" },
  { word: "\u0630\u0631\u0629", category: "food", difficulty: "medium" },
  { word: "\u0623\u0646\u0627\u0646\u0627\u0633", category: "food", difficulty: "medium" },
  { word: "\u0639\u0646\u0628", category: "food", difficulty: "easy" },
  { word: "\u0644\u064A\u0645\u0648\u0646", category: "food", difficulty: "easy" },
  { word: "\u0639\u0633\u0644", category: "food", difficulty: "medium" },
  // أشياء (Objects)
  { word: "\u0633\u064A\u0627\u0631\u0629", category: "objects", difficulty: "easy" },
  { word: "\u0637\u0627\u0626\u0631\u0629", category: "objects", difficulty: "easy" },
  { word: "\u0633\u0627\u0639\u0629", category: "objects", difficulty: "easy" },
  { word: "\u0645\u0641\u062A\u0627\u062D", category: "objects", difficulty: "easy" },
  { word: "\u0647\u0627\u062A\u0641", category: "objects", difficulty: "easy" },
  { word: "\u0643\u062A\u0627\u0628", category: "objects", difficulty: "easy" },
  { word: "\u0642\u0644\u0645", category: "objects", difficulty: "easy" },
  { word: "\u0646\u0638\u0627\u0631\u0629", category: "objects", difficulty: "easy" },
  { word: "\u0645\u0638\u0644\u0629", category: "objects", difficulty: "easy" },
  { word: "\u0643\u0631\u0633\u064A", category: "objects", difficulty: "easy" },
  { word: "\u0633\u0631\u064A\u0631", category: "objects", difficulty: "easy" },
  { word: "\u0645\u0642\u0635", category: "objects", difficulty: "easy" },
  { word: "\u0634\u0645\u0639\u0629", category: "objects", difficulty: "easy" },
  { word: "\u0643\u0627\u0645\u064A\u0631\u0627", category: "objects", difficulty: "medium" },
  { word: "\u0633\u0645\u0627\u0639\u0629", category: "objects", difficulty: "medium" },
  { word: "\u062F\u0631\u0627\u062C\u0629", category: "objects", difficulty: "easy" },
  { word: "\u0633\u0641\u064A\u0646\u0629", category: "objects", difficulty: "medium" },
  { word: "\u062A\u0627\u062C", category: "objects", difficulty: "easy" },
  { word: "\u062E\u0627\u062A\u0645", category: "objects", difficulty: "easy" },
  { word: "\u062D\u0642\u064A\u0628\u0629", category: "objects", difficulty: "medium" },
  { word: "\u0645\u0635\u0628\u0627\u062D", category: "objects", difficulty: "easy" },
  { word: "\u0645\u0631\u0622\u0629", category: "objects", difficulty: "medium" },
  { word: "\u0628\u0648\u0635\u0644\u0629", category: "objects", difficulty: "hard" },
  { word: "\u0635\u0627\u0631\u0648\u062E", category: "objects", difficulty: "medium" },
  { word: "\u0643\u0645\u0628\u064A\u0648\u062A\u0631", category: "objects", difficulty: "easy" },
  { word: "\u063A\u064A\u062A\u0627\u0631", category: "objects", difficulty: "medium" },
  { word: "\u062F\u0631\u0639", category: "objects", difficulty: "medium" },
  { word: "\u0641\u0627\u0646\u0648\u0633", category: "objects", difficulty: "medium" },
  { word: "\u0645\u0646\u0638\u0627\u0631", category: "objects", difficulty: "hard" },
  { word: "\u0637\u0628\u0644", category: "objects", difficulty: "medium" },
  // طبيعة (Nature)
  { word: "\u0634\u0645\u0633", category: "nature", difficulty: "easy" },
  { word: "\u0642\u0645\u0631", category: "nature", difficulty: "easy" },
  { word: "\u0646\u062C\u0645\u0629", category: "nature", difficulty: "easy" },
  { word: "\u0633\u062D\u0627\u0628\u0629", category: "nature", difficulty: "easy" },
  { word: "\u0634\u062C\u0631\u0629", category: "nature", difficulty: "easy" },
  { word: "\u0648\u0631\u062F\u0629", category: "nature", difficulty: "easy" },
  { word: "\u062C\u0628\u0644", category: "nature", difficulty: "easy" },
  { word: "\u0628\u062D\u0631", category: "nature", difficulty: "easy" },
  { word: "\u0628\u0631\u0643\u0627\u0646", category: "nature", difficulty: "medium" },
  { word: "\u0646\u062E\u0644\u0629", category: "nature", difficulty: "easy" },
  { word: "\u0642\u0648\u0633 \u0642\u0632\u062D", category: "nature", difficulty: "easy" },
  { word: "\u0645\u0637\u0631", category: "nature", difficulty: "easy" },
  { word: "\u0628\u0631\u0642", category: "nature", difficulty: "easy" },
  { word: "\u0634\u0644\u0627\u0644", category: "nature", difficulty: "medium" },
  { word: "\u062C\u0632\u064A\u0631\u0629", category: "nature", difficulty: "medium" },
  { word: "\u0635\u0628\u0627\u0631", category: "nature", difficulty: "easy" },
  { word: "\u062B\u0644\u062C", category: "nature", difficulty: "easy" },
  { word: "\u0648\u0631\u0642\u0629 \u0634\u062C\u0631", category: "nature", difficulty: "easy" },
  { word: "\u0635\u062F\u0641\u0629", category: "nature", difficulty: "medium" },
  { word: "\u0643\u0647\u0641", category: "nature", difficulty: "hard" },
  // أماكن (Places)
  { word: "\u0628\u064A\u062A", category: "places", difficulty: "easy" },
  { word: "\u0645\u0633\u062C\u062F", category: "places", difficulty: "easy" },
  { word: "\u0645\u062F\u0631\u0633\u0629", category: "places", difficulty: "medium" },
  { word: "\u0645\u0633\u062A\u0634\u0641\u0649", category: "places", difficulty: "medium" },
  { word: "\u0642\u0644\u0639\u0629", category: "places", difficulty: "medium" },
  { word: "\u0647\u0631\u0645", category: "places", difficulty: "easy" },
  { word: "\u062E\u064A\u0645\u0629", category: "places", difficulty: "easy" },
  { word: "\u0645\u0637\u0627\u0631", category: "places", difficulty: "hard" },
  { word: "\u062C\u0633\u0631", category: "places", difficulty: "medium" },
  { word: "\u0645\u0646\u0627\u0631\u0629", category: "places", difficulty: "medium" },
  { word: "\u0645\u0644\u0639\u0628", category: "places", difficulty: "medium" },
  { word: "\u0645\u0643\u062A\u0628\u0629", category: "places", difficulty: "hard" },
  { word: "\u0634\u0627\u0637\u0626", category: "places", difficulty: "medium" },
  { word: "\u0635\u062D\u0631\u0627\u0621", category: "places", difficulty: "medium" },
  { word: "\u062D\u062F\u064A\u0642\u0629", category: "places", difficulty: "medium" },
  { word: "\u0645\u062E\u0628\u0632", category: "places", difficulty: "hard" },
  // رياضة (Sports)
  { word: "\u0643\u0631\u0629 \u0642\u062F\u0645", category: "sports", difficulty: "easy" },
  { word: "\u0643\u0631\u0629 \u0633\u0644\u0629", category: "sports", difficulty: "easy" },
  { word: "\u062A\u0646\u0633", category: "sports", difficulty: "medium" },
  { word: "\u0633\u0628\u0627\u062D\u0629", category: "sports", difficulty: "medium" },
  { word: "\u0645\u0644\u0627\u0643\u0645\u0629", category: "sports", difficulty: "medium" },
  { word: "\u0634\u0637\u0631\u0646\u062C", category: "sports", difficulty: "medium" },
  { word: "\u0631\u0645\u0627\u064A\u0629", category: "sports", difficulty: "hard" },
  { word: "\u062A\u0632\u0644\u062C", category: "sports", difficulty: "hard" },
  { word: "\u063A\u0648\u0644\u0641", category: "sports", difficulty: "medium" },
  { word: "\u0643\u0623\u0633", category: "sports", difficulty: "easy" },
  { word: "\u0645\u064A\u062F\u0627\u0644\u064A\u0629", category: "sports", difficulty: "easy" },
  { word: "\u0635\u0627\u0641\u0631\u0629", category: "sports", difficulty: "medium" },
  { word: "\u0645\u0631\u0645\u0649", category: "sports", difficulty: "easy" },
  { word: "\u0628\u0648\u0644\u064A\u0646\u062C", category: "sports", difficulty: "medium" },
  // مهن (Jobs)
  { word: "\u0637\u0628\u064A\u0628", category: "jobs", difficulty: "easy" },
  { word: "\u0637\u0628\u0627\u062E", category: "jobs", difficulty: "easy" },
  { word: "\u0634\u0631\u0637\u064A", category: "jobs", difficulty: "medium" },
  { word: "\u0631\u0627\u0626\u062F \u0641\u0636\u0627\u0621", category: "jobs", difficulty: "medium" },
  { word: "\u0631\u0633\u0627\u0645", category: "jobs", difficulty: "easy" },
  { word: "\u0646\u062C\u0627\u0631", category: "jobs", difficulty: "medium" },
  { word: "\u0637\u064A\u0627\u0631", category: "jobs", difficulty: "medium" },
  { word: "\u0625\u0637\u0641\u0627\u0626\u064A", category: "jobs", difficulty: "medium" },
  { word: "\u0645\u0632\u0627\u0631\u0639", category: "jobs", difficulty: "medium" },
  { word: "\u0645\u0647\u0646\u062F\u0633", category: "jobs", difficulty: "hard" },
  { word: "\u0635\u064A\u0627\u062F", category: "jobs", difficulty: "medium" },
  { word: "\u062D\u0644\u0627\u0642", category: "jobs", difficulty: "hard" },
  { word: "\u0645\u0639\u0644\u0645", category: "jobs", difficulty: "medium" },
  { word: "\u0633\u0627\u062D\u0631", category: "jobs", difficulty: "medium" }
];
function pickWordChoices(category, excludeWords, count = 3) {
  const pool = ARABIC_WORDS.filter((item) => {
    const matchCategory = category === "all" || item.category === category;
    return matchCategory && !excludeWords.has(item.word);
  });
  const fallbackPool = pool.length >= count ? pool : ARABIC_WORDS.filter(
    (item) => category === "all" || item.category === category
  );
  const source = fallbackPool.length >= count ? [...fallbackPool] : [...ARABIC_WORDS];
  for (let i = source.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }
  return source.slice(0, count).map((item) => item.word);
}

// server/gameManager.ts
var VALID_CATEGORIES = /* @__PURE__ */ new Set([
  "all",
  "animals",
  "food",
  "objects",
  "nature",
  "places",
  "sports",
  "jobs"
]);
var VALID_TOOLS = /* @__PURE__ */ new Set([
  "pen",
  "marker",
  "spray",
  "eraser"
]);
var MAX_ROOMS = 120;
var MAX_CHAT_HISTORY = 120;
var MAX_STROKES_HISTORY = 800;
var CHOOSE_TIME_SEC = 15;
var ROUND_END_TIME_SEC = 6;
var COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
function sanitizeEquipped(raw) {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_EQUIPPED };
  const input = raw;
  const pick = (key) => {
    const val = typeof input[key] === "string" ? input[key] : "";
    const item = getShopItem(val);
    return item && item.slot === key ? item.id : DEFAULT_EQUIPPED[key];
  };
  return {
    avatar: pick("avatar"),
    frame: pick("frame"),
    banner: pick("banner"),
    bubble: pick("bubble"),
    title: pick("title"),
    brush: pick("brush")
  };
}
function sanitizeSettings(raw, fallback) {
  const base = fallback ?? {
    maxPlayers: 8,
    totalRounds: 3,
    drawTimeSec: 60,
    category: "all",
    isPrivate: true,
    roomName: "\u063A\u0631\u0641\u0629 \u0631\u0633\u0645"
  };
  if (!raw || typeof raw !== "object") return { ...base };
  const input = raw;
  const maxPlayers = Math.min(
    12,
    Math.max(2, Math.floor(Number(input.maxPlayers ?? base.maxPlayers) || 8))
  );
  const totalRounds = Math.min(
    8,
    Math.max(1, Math.floor(Number(input.totalRounds ?? base.totalRounds) || 3))
  );
  const allowedTimes = [45, 60, 80, 100];
  const requestedTime = Number(input.drawTimeSec ?? base.drawTimeSec);
  const drawTimeSec = allowedTimes.includes(requestedTime) ? requestedTime : 60;
  const cat = String(input.category ?? base.category);
  const category = VALID_CATEGORIES.has(cat) ? cat : base.category;
  const isPrivate = typeof input.isPrivate === "boolean" ? input.isPrivate : base.isPrivate;
  const roomNameRaw = typeof input.roomName === "string" ? input.roomName.trim() : base.roomName;
  const roomName = Array.from(roomNameRaw || "\u063A\u0631\u0641\u0629 \u0631\u0633\u0645").slice(0, 28).join("");
  return {
    maxPlayers,
    totalRounds,
    drawTimeSec,
    category,
    isPrivate,
    roomName
  };
}
function safePoints(raw) {
  if (!Array.isArray(raw)) return [];
  const pts = [];
  for (let i = 0; i < Math.min(raw.length, 160); i += 1) {
    const p = raw[i];
    if (!p || typeof p !== "object") continue;
    const x = Number(p.x);
    const y = Number(p.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    pts.push({
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y))
    });
  }
  return pts;
}
var GameManager = class {
  constructor() {
    this.clients = /* @__PURE__ */ new Map();
    this.rooms = /* @__PURE__ */ new Map();
    this.tickHandle = setInterval(() => this.tickAllRooms(), 1e3);
  }
  dispose() {
    clearInterval(this.tickHandle);
  }
  registerClient(ws) {
    const id = crypto.randomUUID();
    this.clients.set(id, {
      id,
      ws,
      roomCode: null,
      chatTimestamps: []
    });
    this.send(ws, {
      type: "connected",
      clientId: id,
      rooms: this.listPublicRooms()
    });
    return id;
  }
  unregisterClient(clientId) {
    const conn = this.clients.get(clientId);
    if (!conn) return;
    if (conn.roomCode) {
      this.leaveRoom(clientId);
    }
    this.clients.delete(clientId);
  }
  listPublicRooms() {
    const list = [];
    for (const room of this.rooms.values()) {
      if (room.settings.isPrivate) continue;
      if (room.players.size === 0) continue;
      list.push({
        code: room.code,
        roomName: room.settings.roomName,
        playerCount: room.players.size,
        maxPlayers: room.settings.maxPlayers,
        category: room.settings.category,
        phase: room.phase
      });
    }
    return list.sort((a, b) => b.playerCount - a.playerCount).slice(0, 30);
  }
  handleMessage(clientId, rawText) {
    const conn = this.clients.get(clientId);
    if (!conn) return;
    if (rawText.length > 32e3) return;
    let msg;
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== "object") return;
      msg = parsed;
    } catch {
      return;
    }
    const type = typeof msg.type === "string" ? msg.type : "";
    switch (type) {
      case "room:list":
        this.send(conn.ws, {
          type: "room:list",
          rooms: this.listPublicRooms()
        });
        break;
      case "room:create":
        this.handleCreateRoom(conn, msg);
        break;
      case "room:join":
        this.handleJoinRoom(conn, msg);
        break;
      case "room:quick_match":
        this.handleQuickMatch(conn, msg);
        break;
      case "room:leave":
        this.leaveRoom(clientId);
        this.send(conn.ws, { type: "room:left", rooms: this.listPublicRooms() });
        break;
      case "room:update_settings":
        this.handleUpdateSettings(conn, msg);
        break;
      case "profile:update":
        this.handleProfileUpdate(conn, msg);
        break;
      case "game:start":
        this.handleStartGame(conn);
        break;
      case "game:choose_word":
        this.handleChooseWord(conn, msg);
        break;
      case "game:play_again":
        this.handlePlayAgain(conn);
        break;
      case "canvas:stroke_start":
      case "canvas:stroke_append":
      case "canvas:stroke_end":
        this.handleStrokeEvent(conn, type, msg);
        break;
      case "canvas:fill":
        this.handleFillEvent(conn, msg);
        break;
      case "canvas:undo":
        this.handleUndo(conn);
        break;
      case "canvas:clear":
        this.handleClear(conn);
        break;
      case "chat:send":
        this.handleChatSend(conn, msg);
        break;
      case "ping":
        this.send(conn.ws, { type: "pong" });
        break;
      default:
        break;
    }
  }
  uniqueCode() {
    for (let i = 0; i < 40; i += 1) {
      const candidate = generateRoomCode(5);
      if (!this.rooms.has(candidate)) return candidate;
    }
    return generateRoomCode(6);
  }
  createRoomInternal(settings, hostConn, nickname, equipped) {
    if (this.rooms.size >= MAX_ROOMS) {
      for (const [code2, room2] of this.rooms.entries()) {
        if (room2.players.size === 0) this.rooms.delete(code2);
      }
      if (this.rooms.size >= MAX_ROOMS) return null;
    }
    const code = this.uniqueCode();
    const room = {
      code,
      settings,
      phase: "waiting",
      round: 1,
      turnIndex: 0,
      turnOrder: [hostConn.id],
      drawerId: null,
      timeRemaining: 0,
      wordChoices: [],
      secretWord: null,
      revealOrder: [],
      revealedIndices: [],
      usedWords: /* @__PURE__ */ new Set(),
      players: /* @__PURE__ */ new Map(),
      chat: [],
      strokes: [],
      guessOrder: [],
      lastRoundSummary: null,
      winnerCoins: null,
      createdAt: Date.now()
    };
    room.players.set(hostConn.id, {
      id: hostConn.id,
      nickname,
      score: 0,
      roundScore: 0,
      roundCoins: 0,
      sessionCoinsEarned: 0,
      isHost: true,
      isDrawer: false,
      hasGuessed: false,
      guessRank: null,
      connected: true,
      equipped
    });
    this.rooms.set(code, room);
    hostConn.roomCode = code;
    this.addSystemChat(
      room,
      "system",
      settings.isPrivate ? `\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 \u063A\u0631\u0641\u0629 \u062E\u0627\u0635\u0629 \u0628\u0631\u0645\u0632 ${code}. \u0634\u0627\u0631\u0643 \u0627\u0644\u0631\u0645\u0632 \u0645\u0639 \u0623\u0635\u062F\u0642\u0627\u0626\u0643 \u0644\u0644\u0627\u0646\u0636\u0645\u0627\u0645!` : `\u0623\u0647\u0644\u0627\u064B \u0628\u0643 \u0641\u064A \u063A\u0631\u0641\u0629 "${settings.roomName}".`
    );
    return room;
  }
  handleCreateRoom(conn, msg) {
    if (conn.roomCode) {
      this.leaveRoom(conn.id);
    }
    const nickname = sanitizeNickname(typeof msg.nickname === "string" ? msg.nickname : "") || "\u0641\u0646\u0627\u0646";
    const equipped = sanitizeEquipped(msg.equipped);
    const settings = sanitizeSettings(msg.settings, {
      maxPlayers: 8,
      totalRounds: 3,
      drawTimeSec: 60,
      category: "all",
      isPrivate: true,
      roomName: `\u063A\u0631\u0641\u0629 ${nickname}`
    });
    const room = this.createRoomInternal(settings, conn, nickname, equipped);
    if (!room) {
      this.send(conn.ws, {
        type: "error",
        message: "\u0639\u062F\u062F \u0627\u0644\u063A\u0631\u0641 \u0645\u0645\u062A\u0644\u0626 \u062D\u0627\u0644\u064A\u0627\u064B\u060C \u062D\u0627\u0648\u0644 \u0628\u0639\u062F \u0642\u0644\u064A\u0644."
      });
      return;
    }
    this.broadcastRoomState(room);
  }
  handleJoinRoom(conn, msg) {
    const rawCode = typeof msg.code === "string" ? msg.code.trim().toUpperCase() : "";
    if (!validateRoomCode(rawCode)) {
      this.send(conn.ws, {
        type: "error",
        message: "\u0631\u0645\u0632 \u0627\u0644\u063A\u0631\u0641\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D. \u0623\u062F\u062E\u0644 4 \u0625\u0644\u0649 8 \u0623\u062D\u0631\u0641 \u0623\u0648 \u0623\u0631\u0642\u0627\u0645."
      });
      return;
    }
    const room = this.rooms.get(rawCode);
    if (!room) {
      this.send(conn.ws, {
        type: "error",
        message: `\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u063A\u0631\u0641\u0629 \u0628\u0627\u0644\u0631\u0645\u0632 ${rawCode}.`
      });
      return;
    }
    if (room.players.size >= room.settings.maxPlayers) {
      this.send(conn.ws, {
        type: "error",
        message: "\u0627\u0644\u063A\u0631\u0641\u0629 \u0645\u0645\u062A\u0644\u0626\u0629 \u0628\u0627\u0644\u0643\u0627\u0645\u0644."
      });
      return;
    }
    if (conn.roomCode && conn.roomCode !== room.code) {
      this.leaveRoom(conn.id);
    }
    const nickname = sanitizeNickname(typeof msg.nickname === "string" ? msg.nickname : "") || "\u0641\u0646\u0627\u0646";
    const equipped = sanitizeEquipped(msg.equipped);
    room.players.set(conn.id, {
      id: conn.id,
      nickname,
      score: 0,
      roundScore: 0,
      roundCoins: 0,
      sessionCoinsEarned: 0,
      isHost: room.players.size === 0,
      isDrawer: false,
      hasGuessed: false,
      guessRank: null,
      connected: true,
      equipped
    });
    if (!room.turnOrder.includes(conn.id)) {
      room.turnOrder.push(conn.id);
    }
    conn.roomCode = room.code;
    this.addSystemChat(room, "join", `\u0627\u0646\u0636\u0645 ${nickname} \u0625\u0644\u0649 \u0627\u0644\u063A\u0631\u0641\u0629.`);
    this.broadcastRoomState(room);
  }
  handleQuickMatch(conn, msg) {
    const nickname = sanitizeNickname(typeof msg.nickname === "string" ? msg.nickname : "") || "\u0641\u0646\u0627\u0646";
    const equipped = sanitizeEquipped(msg.equipped);
    let bestRoom = null;
    for (const room2 of this.rooms.values()) {
      if (room2.settings.isPrivate) continue;
      if (room2.players.size >= room2.settings.maxPlayers) continue;
      if (room2.phase === "game_over") continue;
      if (!bestRoom || room2.players.size > bestRoom.players.size) {
        bestRoom = room2;
      }
    }
    if (bestRoom) {
      this.handleJoinRoom(conn, {
        code: bestRoom.code,
        nickname,
        equipped
      });
      return;
    }
    if (conn.roomCode) {
      this.leaveRoom(conn.id);
    }
    const room = this.createRoomInternal(
      {
        maxPlayers: 8,
        totalRounds: 3,
        drawTimeSec: 60,
        category: "all",
        isPrivate: false,
        roomName: `\u0627\u0644\u063A\u0631\u0641\u0629 \u0627\u0644\u0639\u0627\u0645\u0629 ${nickname}`
      },
      conn,
      nickname,
      equipped
    );
    if (!room) {
      this.send(conn.ws, {
        type: "error",
        message: "\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u063A\u0631\u0641\u0629 \u062C\u062F\u064A\u062F\u0629 \u062D\u0627\u0644\u064A\u0627\u064B."
      });
      return;
    }
    this.broadcastRoomState(room);
  }
  leaveRoom(clientId) {
    const conn = this.clients.get(clientId);
    if (!conn || !conn.roomCode) return;
    const room = this.rooms.get(conn.roomCode);
    conn.roomCode = null;
    if (!room) return;
    const leaving = room.players.get(clientId);
    if (!leaving) return;
    room.players.delete(clientId);
    room.turnOrder = room.turnOrder.filter((id) => id !== clientId);
    if (room.players.size === 0) {
      this.rooms.delete(room.code);
      return;
    }
    if (leaving.isHost) {
      const nextHost = room.players.values().next().value;
      if (nextHost) nextHost.isHost = true;
    }
    this.addSystemChat(room, "leave", `\u063A\u0627\u062F\u0631 ${leaving.nickname} \u0627\u0644\u063A\u0631\u0641\u0629.`);
    if ((room.phase === "choosing" || room.phase === "drawing") && room.drawerId === clientId) {
      this.finishRound(room, "drawer_left");
      return;
    }
    if (room.phase === "drawing") {
      this.checkAllGuessed(room);
    }
    this.broadcastRoomState(room);
  }
  handleUpdateSettings(conn, msg) {
    const room = this.getRoomForClient(conn);
    if (!room) return;
    const player = room.players.get(conn.id);
    if (!player?.isHost || room.phase !== "waiting") return;
    room.settings = sanitizeSettings(msg.settings, room.settings);
    this.broadcastRoomState(room);
  }
  handleProfileUpdate(conn, msg) {
    const room = this.getRoomForClient(conn);
    if (!room) return;
    const player = room.players.get(conn.id);
    if (!player) return;
    if (typeof msg.nickname === "string") {
      const cleaned = sanitizeNickname(msg.nickname);
      if (cleaned) player.nickname = cleaned;
    }
    if (msg.equipped) {
      player.equipped = sanitizeEquipped(msg.equipped);
    }
    this.broadcastRoomState(room);
  }
  handleStartGame(conn) {
    const room = this.getRoomForClient(conn);
    if (!room) return;
    const player = room.players.get(conn.id);
    if (!player?.isHost) return;
    if (room.phase !== "waiting" && room.phase !== "game_over") return;
    this.resetMatchState(room);
    this.beginNextTurn(room, true);
  }
  handlePlayAgain(conn) {
    this.handleStartGame(conn);
  }
  resetMatchState(room) {
    room.round = 1;
    room.turnIndex = 0;
    room.turnOrder = Array.from(room.players.keys());
    room.usedWords.clear();
    room.lastRoundSummary = null;
    room.winnerCoins = null;
    room.strokes = [];
    for (const p of room.players.values()) {
      p.score = 0;
      p.roundScore = 0;
      p.roundCoins = 0;
      p.sessionCoinsEarned = 0;
      p.hasGuessed = false;
      p.guessRank = null;
      p.isDrawer = false;
    }
  }
  beginNextTurn(room, isFirst = false) {
    const activeIds = room.turnOrder.filter((id) => room.players.has(id));
    for (const id of room.players.keys()) {
      if (!activeIds.includes(id)) activeIds.push(id);
    }
    room.turnOrder = activeIds;
    if (room.turnOrder.length === 0) {
      room.phase = "waiting";
      return;
    }
    if (!isFirst) {
      room.turnIndex += 1;
      if (room.turnIndex >= room.turnOrder.length) {
        room.turnIndex = 0;
        room.round += 1;
      }
    }
    if (room.round > room.settings.totalRounds) {
      this.finishMatch(room);
      return;
    }
    const drawerId = room.turnOrder[room.turnIndex] ?? room.turnOrder[0];
    room.drawerId = drawerId;
    room.phase = "choosing";
    room.timeRemaining = CHOOSE_TIME_SEC;
    room.secretWord = null;
    room.revealOrder = [];
    room.revealedIndices = [];
    room.strokes = [];
    room.guessOrder = [];
    room.wordChoices = pickWordChoices(room.settings.category, room.usedWords, 3);
    for (const p of room.players.values()) {
      p.isDrawer = p.id === drawerId;
      p.hasGuessed = false;
      p.guessRank = null;
      p.roundScore = 0;
      p.roundCoins = 0;
    }
    const drawer = room.players.get(drawerId);
    if (drawer) {
      this.addSystemChat(
        room,
        "system",
        `\u0627\u0644\u062C\u0648\u0644\u0629 ${room.round} \u0645\u0646 ${room.settings.totalRounds} \u2014 \u062F\u0648\u0631 ${drawer.nickname} \u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0643\u0644\u0645\u0629.`
      );
    }
    this.broadcastRoomState(room);
  }
  handleChooseWord(conn, msg) {
    const room = this.getRoomForClient(conn);
    if (!room || room.phase !== "choosing" || room.drawerId !== conn.id) return;
    const chosen = typeof msg.word === "string" ? msg.word : "";
    const valid = room.wordChoices.includes(chosen) ? chosen : room.wordChoices[0];
    if (!valid) return;
    this.startDrawingPhase(room, valid);
  }
  startDrawingPhase(room, word) {
    room.secretWord = word;
    room.usedWords.add(word);
    room.phase = "drawing";
    room.timeRemaining = room.settings.drawTimeSec;
    room.revealOrder = pickRevealIndices(word, 2);
    room.revealedIndices = [];
    room.strokes = [];
    room.guessOrder = [];
    room.wordChoices = [];
    room.lastRoundSummary = null;
    const drawer = room.drawerId ? room.players.get(room.drawerId) : void 0;
    this.addSystemChat(
      room,
      "system",
      `\u0628\u062F\u0623 ${drawer?.nickname ?? "\u0627\u0644\u0631\u0633\u0627\u0645"} \u0627\u0644\u0631\u0633\u0645 \u0627\u0644\u0622\u0646! \u0627\u0643\u062A\u0628 \u062A\u062E\u0645\u064A\u0646\u0643 \u0641\u064A \u0627\u0644\u062F\u0631\u062F\u0634\u0629.`
    );
    this.broadcastRoomState(room);
  }
  handleStrokeEvent(conn, eventType, msg) {
    const room = this.getRoomForClient(conn);
    if (!room || room.phase !== "drawing" || room.drawerId !== conn.id) return;
    if (eventType === "canvas:stroke_start") {
      const id = typeof msg.id === "string" && msg.id.length <= 64 ? msg.id : crypto.randomUUID();
      const toolRaw = String(msg.tool ?? "pen");
      const tool = VALID_TOOLS.has(toolRaw) ? toolRaw : "pen";
      const color = typeof msg.color === "string" && COLOR_RE.test(msg.color) ? msg.color : "#1C2434";
      const size = Math.max(1, Math.min(48, Number(msg.size) || 4));
      const brushStyle = typeof msg.brushStyle === "string" ? msg.brushStyle.slice(0, 32) : "br_standard";
      const mirror = Boolean(msg.mirror);
      const points = safePoints(msg.points);
      if (points.length === 0) return;
      const stroke = {
        id,
        type: "stroke",
        tool,
        color,
        size,
        brushStyle,
        mirror,
        points
      };
      if (room.strokes.length < MAX_STROKES_HISTORY) {
        room.strokes.push(stroke);
      }
      this.broadcastToRoomExcept(room, conn.id, {
        type: "canvas:stroke_start",
        stroke
      });
      return;
    }
    if (eventType === "canvas:stroke_append") {
      const id = typeof msg.id === "string" ? msg.id : "";
      const points = safePoints(msg.points);
      if (!id || points.length === 0) return;
      const existing = room.strokes.find(
        (s) => s.type === "stroke" && s.id === id
      );
      if (existing && existing.points.length < 1800) {
        existing.points.push(...points);
      }
      this.broadcastToRoomExcept(room, conn.id, {
        type: "canvas:stroke_append",
        id,
        points
      });
      return;
    }
    if (eventType === "canvas:stroke_end") {
      const id = typeof msg.id === "string" ? msg.id : "";
      if (!id) return;
      this.broadcastToRoomExcept(room, conn.id, {
        type: "canvas:stroke_end",
        id
      });
    }
  }
  handleFillEvent(conn, msg) {
    const room = this.getRoomForClient(conn);
    if (!room || room.phase !== "drawing" || room.drawerId !== conn.id) return;
    const x = Number(msg.x);
    const y = Number(msg.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const color = typeof msg.color === "string" && COLOR_RE.test(msg.color) ? msg.color : "#1C2434";
    const action = {
      id: typeof msg.id === "string" && msg.id.length <= 64 ? msg.id : crypto.randomUUID(),
      type: "fill",
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
      color
    };
    if (room.strokes.length < MAX_STROKES_HISTORY) {
      room.strokes.push(action);
    }
    this.broadcastToRoomExcept(room, conn.id, {
      type: "canvas:fill",
      action
    });
  }
  handleUndo(conn) {
    const room = this.getRoomForClient(conn);
    if (!room || room.phase !== "drawing" || room.drawerId !== conn.id) return;
    if (room.strokes.length === 0) return;
    room.strokes.pop();
    this.broadcastToRoom(room, { type: "canvas:sync", strokes: room.strokes });
  }
  handleClear(conn) {
    const room = this.getRoomForClient(conn);
    if (!room || room.phase !== "drawing" || room.drawerId !== conn.id) return;
    room.strokes = [];
    this.broadcastToRoom(room, { type: "canvas:clear" });
  }
  handleChatSend(conn, msg) {
    const room = this.getRoomForClient(conn);
    if (!room) return;
    const player = room.players.get(conn.id);
    if (!player) return;
    const now = Date.now();
    conn.chatTimestamps = conn.chatTimestamps.filter((t) => now - t < 4e3);
    if (conn.chatTimestamps.length >= 6) return;
    conn.chatTimestamps.push(now);
    const rawText = typeof msg.text === "string" ? msg.text.trim() : "";
    const text = Array.from(rawText).slice(0, 120).join("");
    if (!text) return;
    if (room.phase !== "drawing" || !room.secretWord) {
      this.pushAndBroadcastChat(room, {
        id: crypto.randomUUID(),
        kind: "chat",
        senderId: player.id,
        senderName: player.nickname,
        bubbleStyle: player.equipped.bubble,
        text,
        timestamp: now
      });
      return;
    }
    if (player.isDrawer || player.hasGuessed) {
      const chatMsg = {
        id: crypto.randomUUID(),
        kind: "guessed_chat",
        senderId: player.id,
        senderName: player.nickname,
        bubbleStyle: player.equipped.bubble,
        text,
        timestamp: now
      };
      this.pushChat(room, chatMsg);
      for (const p of room.players.values()) {
        if (p.isDrawer || p.hasGuessed) {
          const targetConn = this.clients.get(p.id);
          if (targetConn) this.send(targetConn.ws, { type: "chat:new", message: chatMsg });
        }
      }
      return;
    }
    const result = checkGuess(text, room.secretWord);
    if (result === "exact") {
      const rank = room.guessOrder.length + 1;
      const points = calculateGuesserPoints(
        rank,
        room.timeRemaining,
        room.settings.drawTimeSec
      );
      const coins = calculateRoundCoins({ role: "guesser", rank });
      player.hasGuessed = true;
      player.guessRank = rank;
      player.score += points;
      player.roundScore += points;
      player.roundCoins += coins;
      player.sessionCoinsEarned += coins;
      room.guessOrder.push({
        playerId: player.id,
        nickname: player.nickname,
        rank,
        points,
        coins
      });
      this.addSystemChat(
        room,
        "correct",
        `\u062E\u0645\u0651\u0646 ${player.nickname} \u0627\u0644\u0643\u0644\u0645\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629! \u0627\u0644\u0645\u0631\u0643\u0632 ${rank} (+${points} \u0646\u0642\u0637\u0629)`,
        { rank, points }
      );
      this.send(conn.ws, {
        type: "coins:earned",
        amount: coins,
        reason: `\u062A\u062E\u0645\u064A\u0646 \u0635\u062D\u064A\u062D \u2014 \u0627\u0644\u0645\u0631\u0643\u0632 ${rank}`
      });
      this.broadcastRoomState(room);
      this.checkAllGuessed(room);
      return;
    }
    if (result === "close") {
      this.send(conn.ws, {
        type: "chat:new",
        message: {
          id: crypto.randomUUID(),
          kind: "close",
          text: `"${text}" \u2014 \u0642\u0631\u064A\u0628 \u062C\u062F\u0627\u064B! \u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649.`,
          timestamp: now
        }
      });
      return;
    }
    this.pushAndBroadcastChat(room, {
      id: crypto.randomUUID(),
      kind: "chat",
      senderId: player.id,
      senderName: player.nickname,
      bubbleStyle: player.equipped.bubble,
      text,
      timestamp: now
    });
  }
  checkAllGuessed(room) {
    const guessers = Array.from(room.players.values()).filter((p) => !p.isDrawer);
    if (guessers.length === 0) return;
    if (guessers.every((p) => p.hasGuessed)) {
      this.finishRound(room, "all_guessed");
    }
  }
  finishRound(room, reason) {
    const word = room.secretWord ?? "";
    const drawer = room.drawerId ? room.players.get(room.drawerId) : void 0;
    const totalGuessers = Array.from(room.players.values()).filter(
      (p) => !p.isDrawer
    ).length;
    const drawerPoints = calculateDrawerPoints(
      room.guessOrder.length,
      totalGuessers
    );
    const drawerCoins = calculateRoundCoins({
      role: "drawer",
      correctCount: room.guessOrder.length
    });
    if (drawer && drawerPoints > 0) {
      drawer.score += drawerPoints;
      drawer.roundScore += drawerPoints;
      drawer.roundCoins += drawerCoins;
      drawer.sessionCoinsEarned += drawerCoins;
      const dConn = this.clients.get(drawer.id);
      if (dConn && drawerCoins > 0) {
        this.send(dConn.ws, {
          type: "coins:earned",
          amount: drawerCoins,
          reason: `\u0645\u0643\u0627\u0641\u0623\u0629 \u0627\u0644\u0631\u0633\u0645 (${room.guessOrder.length} \u062A\u062E\u0645\u064A\u0646\u0627\u062A \u0635\u062D\u064A\u062D\u0629)`
        });
      }
    }
    room.lastRoundSummary = {
      word,
      drawerName: drawer?.nickname ?? "\u0627\u0644\u0631\u0633\u0627\u0645",
      drawerPoints,
      guessers: [...room.guessOrder],
      reason
    };
    room.phase = "round_end";
    room.timeRemaining = ROUND_END_TIME_SEC;
    if (word) {
      this.addSystemChat(
        room,
        "system",
        reason === "all_guessed" ? `\u062E\u0645\u0651\u0646 \u0627\u0644\u062C\u0645\u064A\u0639 \u0627\u0644\u0643\u0644\u0645\u0629! \u0627\u0644\u0643\u0644\u0645\u0629 \u0647\u064A: ${word}` : reason === "drawer_left" ? `\u063A\u0627\u062F\u0631 \u0627\u0644\u0631\u0633\u0627\u0645. \u0643\u0627\u0646\u062A \u0627\u0644\u0643\u0644\u0645\u0629: ${word}` : `\u0627\u0646\u062A\u0647\u0649 \u0627\u0644\u0648\u0642\u062A! \u0627\u0644\u0643\u0644\u0645\u0629 \u0647\u064A: ${word}`
      );
    }
    this.broadcastRoomState(room);
  }
  finishMatch(room) {
    room.phase = "game_over";
    room.timeRemaining = 0;
    room.drawerId = null;
    const sorted = Array.from(room.players.values()).sort(
      (a, b) => b.score - a.score
    );
    const winnerCoins = {};
    sorted.forEach((p, idx) => {
      const placement = idx + 1;
      const bonus = calculateMatchFinishCoins(placement, sorted.length);
      winnerCoins[p.id] = p.sessionCoinsEarned + bonus;
      const pConn = this.clients.get(p.id);
      if (pConn) {
        this.send(pConn.ws, {
          type: "match:reward",
          coins: bonus,
          placement,
          score: p.score,
          won: placement === 1 && sorted.length > 1
        });
      }
    });
    room.winnerCoins = winnerCoins;
    this.broadcastRoomState(room);
  }
  tickAllRooms() {
    for (const room of this.rooms.values()) {
      if (room.players.size === 0) {
        this.rooms.delete(room.code);
        continue;
      }
      if (room.phase === "choosing") {
        room.timeRemaining -= 1;
        if (room.timeRemaining <= 0) {
          const fallbackWord = room.wordChoices[0] ?? "\u0642\u0637\u0629";
          this.startDrawingPhase(room, fallbackWord);
        } else {
          this.broadcastToRoom(room, {
            type: "game:tick",
            timeRemaining: room.timeRemaining,
            wordHint: ""
          });
        }
        continue;
      }
      if (room.phase === "drawing") {
        room.timeRemaining -= 1;
        const total = room.settings.drawTimeSec;
        if (room.secretWord && room.timeRemaining === Math.floor(total * 0.5) && room.revealOrder.length >= 1 && room.revealedIndices.length === 0) {
          room.revealedIndices.push(room.revealOrder[0]);
        } else if (room.secretWord && room.timeRemaining === Math.floor(total * 0.25) && room.revealOrder.length >= 2 && room.revealedIndices.length === 1) {
          room.revealedIndices.push(room.revealOrder[1]);
        }
        if (room.timeRemaining <= 0) {
          this.finishRound(room, "timeout");
        } else {
          const wordHint = room.secretWord ? generateWordHint(room.secretWord, room.revealedIndices) : "";
          this.broadcastToRoom(room, {
            type: "game:tick",
            timeRemaining: room.timeRemaining,
            wordHint
          });
        }
        continue;
      }
      if (room.phase === "round_end") {
        room.timeRemaining -= 1;
        if (room.timeRemaining <= 0) {
          this.beginNextTurn(room, false);
        } else {
          this.broadcastToRoom(room, {
            type: "game:tick",
            timeRemaining: room.timeRemaining,
            wordHint: room.secretWord ?? ""
          });
        }
      }
    }
  }
  getRoomForClient(conn) {
    if (!conn.roomCode) return void 0;
    return this.rooms.get(conn.roomCode);
  }
  pushChat(room, message) {
    room.chat.push(message);
    if (room.chat.length > MAX_CHAT_HISTORY) {
      room.chat.shift();
    }
  }
  addSystemChat(room, kind, text, extra) {
    const msg = {
      id: crypto.randomUUID(),
      kind,
      text,
      rank: extra?.rank,
      points: extra?.points,
      timestamp: Date.now()
    };
    this.pushAndBroadcastChat(room, msg);
  }
  pushAndBroadcastChat(room, message) {
    this.pushChat(room, message);
    this.broadcastToRoom(room, { type: "chat:new", message });
  }
  buildSnapshotFor(room, viewerId) {
    const viewer = room.players.get(viewerId);
    const canSeeSecret = room.phase === "round_end" || room.phase === "game_over" || Boolean(viewer?.isDrawer) || Boolean(viewer?.hasGuessed);
    const visibleChat = room.chat.filter((m) => {
      if (m.kind === "guessed_chat") {
        return Boolean(viewer?.isDrawer) || Boolean(viewer?.hasGuessed) || room.phase === "round_end";
      }
      return true;
    });
    const players = Array.from(room.players.values()).map((p) => ({
      id: p.id,
      nickname: p.nickname,
      score: p.score,
      roundScore: p.roundScore,
      isHost: p.isHost,
      isDrawer: p.isDrawer,
      hasGuessed: p.hasGuessed,
      guessRank: p.guessRank,
      connected: p.connected,
      equipped: p.equipped
    })).sort((a, b) => b.score - a.score);
    return {
      code: room.code,
      settings: room.settings,
      phase: room.phase,
      round: room.round,
      turnIndex: room.turnIndex,
      drawerId: room.drawerId,
      timeRemaining: room.timeRemaining,
      wordHint: room.secretWord && room.phase === "drawing" ? generateWordHint(room.secretWord, room.revealedIndices) : room.secretWord ?? "",
      wordLength: room.secretWord ? Array.from(room.secretWord.replace(/\s+/g, "")).length : 0,
      wordChoices: room.phase === "choosing" && room.drawerId === viewerId ? room.wordChoices : null,
      secretWord: canSeeSecret ? room.secretWord : null,
      players,
      chat: visibleChat,
      strokes: room.strokes,
      lastRoundSummary: room.lastRoundSummary,
      winnerCoins: room.winnerCoins,
      yourId: viewerId
    };
  }
  broadcastRoomState(room) {
    for (const playerId of room.players.keys()) {
      const conn = this.clients.get(playerId);
      if (!conn) continue;
      this.send(conn.ws, {
        type: "room:state",
        room: this.buildSnapshotFor(room, playerId)
      });
    }
  }
  broadcastToRoom(room, payload) {
    const encoded = JSON.stringify(payload);
    for (const playerId of room.players.keys()) {
      const conn = this.clients.get(playerId);
      if (conn && conn.ws.readyState === conn.ws.OPEN) {
        conn.ws.send(encoded);
      }
    }
  }
  broadcastToRoomExcept(room, excludeId, payload) {
    const encoded = JSON.stringify(payload);
    for (const playerId of room.players.keys()) {
      if (playerId === excludeId) continue;
      const conn = this.clients.get(playerId);
      if (conn && conn.ws.readyState === conn.ws.OPEN) {
        conn.ws.send(encoded);
      }
    }
  }
  send(ws, payload) {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }
};

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT) || 3e3;
var isProd = process.env.NODE_ENV === "production";
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "100kb" }));
  const gameManager = new GameManager();
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.get("/api/rooms", (_req, res) => {
    res.json({ rooms: gameManager.listPublicRooms() });
  });
  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: "/ws",
    maxPayload: 64 * 1024
  });
  wss.on("connection", (ws) => {
    const clientId = gameManager.registerClient(ws);
    ws.on("message", (data) => {
      const text = typeof data === "string" ? data : data.toString("utf8");
      gameManager.handleMessage(clientId, text);
    });
    ws.on("close", () => {
      gameManager.unregisterClient(clientId);
    });
    ws.on("error", () => {
      gameManager.unregisterClient(clientId);
    });
  });
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "../dist");
    const fallbackDist = path.resolve(process.cwd(), "dist");
    const staticRoot = fs.existsSync(distPath) ? distPath : fallbackDist;
    app.use(express.static(staticRoot));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(staticRoot, "index.html"));
    });
  }
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Risha server running at http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
