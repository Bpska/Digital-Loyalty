import 'dart:math' as math;

class SearchablePlace {
  final String name;
  final String category;
  final String address;
  final String city;
  final String tagline;

  const SearchablePlace({
    required this.name,
    required this.category,
    required this.address,
    required this.city,
    required this.tagline,
  });
}

class SmartSearchResult<T> {
  final List<T> items;
  final String? correctedQuery;

  const SmartSearchResult({
    required this.items,
    this.correctedQuery,
  });
}

class SmartPlaceSearch {
  static const Set<String> _stopWords = {
    'best',
    'top',
    'good',
    'great',
    'nice',
    'famous',
    'popular',
    'nearby',
    'near',
    'around',
    'in',
    'at',
    'on',
    'by',
    'the',
    'a',
    'an',
    'for',
    'of',
    'to',
    'me',
    'find',
    'show',
    'place',
    'places',
    'shop',
    'shops',
    'store',
    'stores',
  };

  static const Map<String, List<String>> _synonyms = {
    'cafe': ['cafe', 'cafes', 'coffee', 'tea', 'bakery', 'bistro', 'restaurant', 'dining', 'food'],
    'coffee': ['cafe', 'coffee', 'espresso', 'bakery', 'tea'],
    'restaurant': ['restaurant', 'cafe', 'dining', 'food', 'bistro'],
    'hotel': ['hotel', 'hotels', 'stay', 'stays', 'room', 'rooms', 'resort', 'lodge'],
    'stay': ['hotel', 'stay', 'room', 'resort', 'lodge'],
    'salon': ['salon', 'salons', 'spa', 'hair', 'barber', 'parlour', 'parlor', 'beauty'],
    'spa': ['salon', 'spa', 'massage', 'beauty'],
    'grocery': ['grocery', 'groceries', 'kirana', 'mart', 'supermarket'],
    'kirana': ['kirana', 'grocery', 'mart', 'supermarket'],
    'pharmacy': ['pharmacy', 'medical', 'chemist', 'medicine'],
  };

  static const List<String> _knownCategoryWords = [
    'cafe',
    'coffee',
    'restaurant',
    'dining',
    'bakery',
    'hotel',
    'stay',
    'resort',
    'salon',
    'spa',
    'grocery',
    'kirana',
    'pharmacy',
  ];

  static int _levenshtein(String a, String b) {
    if (a == b) return 0;
    if (a.isEmpty) return b.length;
    if (b.isEmpty) return a.length;

    final prev = List<int>.generate(b.length + 1, (i) => i);
    final curr = List<int>.filled(b.length + 1, 0);

    for (var i = 0; i < a.length; i++) {
      curr[0] = i + 1;
      for (var j = 0; j < b.length; j++) {
        final cost = a.codeUnitAt(i) == b.codeUnitAt(j) ? 0 : 1;
        curr[j + 1] = math.min(
          math.min(curr[j] + 1, prev[j + 1] + 1),
          prev[j] + cost,
        );
      }
      for (var j = 0; j <= b.length; j++) {
        prev[j] = curr[j];
      }
    }
    return prev[b.length];
  }

  static List<String> _tokenize(String raw) {
    return raw
        .toLowerCase()
        .replaceAll(RegExp(r'[^a-z0-9\s]'), ' ')
        .split(RegExp(r'\s+'))
        .where((w) => w.isNotEmpty)
        .toList();
  }

  static SmartSearchResult<T> search<T>({
    required String query,
    required List<T> items,
    required SearchablePlace Function(T item) extractor,
  }) {
    final rawTokens = _tokenize(query);
    if (rawTokens.isEmpty) {
      return SmartSearchResult(items: items);
    }

    final meaningfulTokens =
        rawTokens.where((t) => !_stopWords.contains(t)).toList();
    final tokens = meaningfulTokens.isNotEmpty ? meaningfulTokens : rawTokens;

    // Build vocabulary from all registered places + known category words
    final vocab = <String>{..._knownCategoryWords};
    final extracted = <T, SearchablePlace>{};
    for (final item in items) {
      final info = extractor(item);
      extracted[item] = info;
      vocab.addAll(_tokenize(info.name));
      vocab.addAll(_tokenize(info.category));
      vocab.addAll(_tokenize(info.address));
      vocab.addAll(_tokenize(info.city));
      vocab.addAll(_tokenize(info.tagline));
    }

    // Auto-correct misspelled tokens against vocabulary
    var anyCorrected = false;
    final correctedTokens = <String>[];
    for (final token in tokens) {
      if (vocab.contains(token) || token.length <= 2) {
        correctedTokens.add(token);
        continue;
      }
      // Check prefix match first (e.g. "pat" -> keep as prefix, don't force)
      final hasPrefixMatch = vocab.any((v) => v.startsWith(token));
      if (hasPrefixMatch) {
        correctedTokens.add(token);
        continue;
      }
      final maxDist = token.length <= 4 ? 1 : 2;
      String? bestWord;
      var bestDist = maxDist + 1;
      for (final word in vocab) {
        if ((word.length - token.length).abs() > maxDist) continue;
        final d = _levenshtein(token, word);
        if (d < bestDist) {
          bestDist = d;
          bestWord = word;
        }
      }
      if (bestWord != null && bestWord != token) {
        correctedTokens.add(bestWord);
        anyCorrected = true;
      } else {
        correctedTokens.add(token);
      }
    }

    final scored = <(T item, int score)>[];
    for (final item in items) {
      final info = extracted[item]!;
      final nameL = info.name.toLowerCase();
      final catL = info.category.toLowerCase();
      final addrL = info.address.toLowerCase();
      final cityL = info.city.toLowerCase();
      final tagL = info.tagline.toLowerCase();
      final combined = '$nameL $catL $addrL $cityL $tagL';
      final itemWords = _tokenize(combined);

      var matchedCount = 0;
      var score = 0;

      for (final token in correctedTokens) {
        final variants = _synonyms[token] ?? [token];
        var tokenMatched = false;

        for (final v in variants) {
          if (nameL.contains(v)) {
            score += v == token ? 10 : 7;
            tokenMatched = true;
          }
          if (catL.contains(v)) {
            score += v == token ? 8 : 6;
            tokenMatched = true;
          }
          if (addrL.contains(v) || cityL.contains(v)) {
            score += 8;
            tokenMatched = true;
          }
          if (tagL.contains(v)) {
            score += 4;
            tokenMatched = true;
          }
        }

        // Fuzzy fallback for slightly misspelled words in place fields
        if (!tokenMatched && token.length >= 3) {
          final maxDist = token.length <= 4 ? 1 : 2;
          for (final w in itemWords) {
            if ((w.length - token.length).abs() <= maxDist &&
                _levenshtein(token, w) <= maxDist) {
              score += 3;
              tokenMatched = true;
              break;
            }
          }
        }

        if (tokenMatched) {
          matchedCount++;
        }
      }

      if (matchedCount == 0) continue;
      // Strongly boost items matching ALL search tokens (e.g. "cafe" AND "patia")
      if (matchedCount == correctedTokens.length) {
        score += 25;
      }
      scored.add((item, score));
    }

    scored.sort((a, b) => b.$2.compareTo(a.$2));

    return SmartSearchResult(
      items: scored.map((e) => e.$1).toList(),
      correctedQuery: anyCorrected ? correctedTokens.join(' ') : null,
    );
  }
}
