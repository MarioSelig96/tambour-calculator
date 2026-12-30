# Rechenwege und Strategie

[English](CALCULATIONS.md) · **Deutsch**

Dieses Dokument erklärt jede Rechnung der App: woher die Formeln kommen, wie sie umgekehrt werden und nach welcher Strategie die Optimierer (Schwarte ändern, Optimal-Einstellung, Klebestellen-Bot, Verschiedene Durchmesser, Kombibreite-Rechner) ihre Vorschläge finden. Die Funktionsnamen beziehen sich auf `index.html`.

**Bezeichnungen**

| Zeichen | Bedeutung |
|---|---|
| `H` | Hülsen-Ø (innen, Stange) |
| `K` | Eisen-Ø (Tambourwelle) |
| `F` | Korrekturfaktor |
| `d` | Rollendurchmesser einer Stange |
| `n` | Anzahl Stangen in einer Zeile |
| `D` | Soll-Ø |
| `s` | Schwarte (radial) |
| `Tmax` | max. Tambour-Ø |

Alle Längen sind in derselben Einheit angegeben.

---

## 1. Grundprinzip: Flächenerhaltung

Eine aufgewickelte Papierbahn mit Dicke *t* und Länge *ℓ* hat die Querschnittsfläche *t · ℓ*. Aufgewickelt bildet sie einen Kreisring. Der Kreisring mit Außen-Ø *a* und Innen-Ø *i* hat die Fläche

```
π/4 · (a² − i²)
```

Beim Umwickeln vom Tambour auf Stangen bleiben Bahnlänge und Dicke gleich, also auch die Fläche:

```
π/4 · ((K + 2s)² − K²)  =  Σ π/4 · n · (d² − H²)
```

Der Faktor π/4 steht auf beiden Seiten und fällt weg. Die App rechnet deshalb überall mit der **Papierfläche** in „Durchmesser²“:

```
A = Σ n · (d² − H²)
```

## 2. Hauptrechner: Stangen → Schwarte (`schwarte`, `update`)

Aus `(K + 2s)² − K² = A` folgt:

```
s₀ = (√(A + K²) − K) / 2 · F
```

**Korrekturfaktor F:** Papier liegt auf dem Tambour meist etwas anders gewickelt (härter oder weicher) als auf der fertigen Stange. Die reine Geometrie stimmt dann nicht genau mit der Praxis überein. F ist ein empirischer Faktor, den man an der eigenen Maschine einmal kalibriert:

```
F = gemessene Schwarte / berechnete Schwarte
```

Er wirkt direkt auf die Netto-Schwarte.

**Einzeln / kumuliert:** Unter jeder Stangenzeile stehen zwei Werte. *Einzeln* ist die Schwarte nur dieser Zeile. *Kumuliert* ist die Schwarte aller Zeilen bis hierhin. Am kumulierten Wert sieht man, bei welcher Schwarte am Tambour die jeweilige Zeile fertig ist.

### Ausschuss und Klebestellen als Ringe

Ausschuss und Klebestellen werden als Bereiche *von–bis* eingetragen. Gemessen wird vom Eisen aus, also so, wie man am Tambour messen würde. Jeder Bereich ist ein Ring auf dem Tambour:

```
ring = (K + 2·bis)² − (K + 2·von)²
```

Die Ringe sind Papier, das zusätzlich auf dem Tambour sein muss. Ihre Flächen werden zur Netto-Fläche addiert:

```
d₀    = K + 2·s₀                     (Tambour-Ø nur für die Stangen)
L     = Σ ring                       (alle Zeilen einzeln, z. B. 2 Tamboure à 0–3 = 2 Ringe)
s     = (√(d₀² + L) − K) / 2         (benötigte Schwarte)
Ø     = K + 2·s
```

**Warum die Ringfläche mit ihren echten Radien eingeht:** Die Ringe liegen an einer festen Stelle des Tambours. Unten am Eisen ist ein Zentimeter Schwarte weniger Papier als außen. Die Ringfläche gibt also genau die Papiermenge an, die dort verloren geht. Diese Menge wird auf den Netto-Tambour aufgeschlagen.

**Auslastung:** Die App zeigt `Ø / Tmax` als Prozentbalken. Über 100 % zeigt sie „zu groß!“.

### Umkehrung: Schwarte → Papierfläche (`paperFor`)

Die Optimierer brauchen den umgekehrten Weg. Gegeben ist eine Schwarte *s* inklusive aller Ringe *L*. Gesucht ist, wie viel Stangenpapier darin steckt:

```
dT   = K + 2s
dN²  = dT² − L                          (Ringe abziehen)
s₀   = (√dN² − K) / 2                   (reale Netto-Schwarte)
x    = 2·s₀ / F + K                     (Faktor herausrechnen)
A    = x² − K²
```

Ist `dN² ≤ K²`, besteht die Schwarte nur aus Ausschuss. Dann ist `A = 0`.

Die Funktion `schwForPaper(c, P, L)` ist das Gegenstück dazu. Sie rechnet Papierfläche *P* auf einem Tambour mit Verlustring *L* in Schwarte um:

```
dN = K + F · (√(P + K²) − K)
s  = (√(dN² + L) − K) / 2
```

---

## 3. Klebestellen-Bot (`abCalc`)

### 3.1 Aufgabe

Es liegen bis zu 12 **Abriss-Tamboure** mit Restschwarte vor, teils mit Ausschuss unten am Eisen. Daraus sollen Stangen auf Soll entstehen. Tamboure lassen sich zu **Ketten** zusammenkleben: Wenn der eine leer ist, geht es am nächsten weiter. Jede Klebestelle kostet Zeit und ist ein Qualitätsrisiko, und jeder Rest ist Ausschuss. Gesucht ist die Aufteilung der Tamboure in Ketten mit **möglichst wenig Ausschuss bei möglichst wenig Klebestellen**.

### 3.2 Regeln

| Regel | Standard | Bedeutung |
|---|---|---|
| Klebegrenze ohne Ausschuss | 10 cm | Restschwarte, ab der der Rest angeklebt werden muss. Darunter ist er Ausschuss. |
| Klebegrenze mit Ausschuss | 12,3 cm | Dasselbe für Tamboure mit Ausschuss unten. |
| Übermaß max. | 5 mm | Stangen dürfen so viel größer als das Soll werden, nie mehr als 5 mm. |
| Untermaß max. | 5 cm | Stangen dürfen so viel kleiner werden, aber nur, wenn das Papier knapp nicht für eine weitere Stange auf Soll reicht. |
| Max. Klebestellen je Stange | 2 | So viele Klebestellen dürfen höchstens in einer fertigen Stange liegen. |
| Rollenschneider | 2 | Anzahl Rollenschneider, auf die die PM-Tamboure verteilt werden. |
| Ausschuss unten am PM-Tambour | 0 | Verlustring am neuen Tambour von der PM. |

Der Bot ist **abgekapselt**. Von den Hauptrechner-Werten nimmt er nur die Parameter Hülse, Eisen, Faktor, max. Tambour-Ø und Einheit. Stangen, Ausschuss und Klebestellen aus dem Hauptmenü fließen nicht ein.

### 3.3 Vorbereitung je Tambour

Für jeden Abriss-Tambour mit Schwarte *s* und Ausschuss unten *a* rechnet der Bot:

```
L  = (K + 2a)² − K²             eigener Verlustring
p  = paperFor(s, L)             nutzbares Papier
Lp = paperFor(Grenze, L)        Papier, das der Klebegrenze entspricht
```

Mit `P = D² − H²` (Papier einer Soll-Stange) und `Pmin = (D − Untermaß)² − H²` sind alle Mengen in „Stangen-Anteilen“ vergleichbar.

### 3.4 Bewertung einer Kette (jede Teilmenge)

Für **jede** der `2^m − 1` Teilmengen von Tambouren (bei 12 Tambouren 4095) bewertet der Bot, was passiert, wenn genau diese Tamboure zusammengeklebt werden:

1. Papier `X = Σ p`. Anzahl Stangen `k = ⌊X / Pmin⌋`.
2. **Durchmesser:**
   - Fall *knapp*, also `X ≤ k · P`: Das Papier reicht für k Stangen, aber nicht für k auf Soll. Die k Stangen werden gleichmäßig verkleinert, auf das Raster abgerundet und auf `[D − Untermaß, D]` begrenzt.
   - Sonst: k Stangen genau auf Soll.

   Der Rest ist dann `r = X − k · (d² − H²)`.
3. **Wo bleibt der Rest?** Der Rest steckt im *letzten* Tambour der Kette. Der Bot wählt als letzten den Tambour, auf dem der Rest am ehesten **unter die Klebegrenze** fällt: Unter den Tambouren, die den Rest fassen können, nimmt er den mit dem größten Grenzwert `Lp`.
4. **Ankleben oder Ausschuss?** Ist der Rest mindestens die Klebegrenze, muss er an den nächsten PM-Tambour geklebt werden. Das ist eine Klebestelle mehr, aber kein Ausschuss. Liegt er darunter, ist er Ausschuss.
5. **Übermaß gegen Klebestellen:** Müsste geklebt werden, prüft der Bot, ob die k Stangen um bis zu +5 mm größer genug Papier verbrauchen, damit der Rest unter die Klebegrenze fällt. Dann entfällt die Klebestelle.
6. **Übermaß gegen Ausschuss:** Bleibt ein Rest als Ausschuss, werden die Stangen bis zum Übermaß-Limit größer gefahren (`d = min(D + Übermaß, √(X/k + H²))`). So landet möglichst viel Papier in den Stangen statt im Ausschuss. Ausgenommen ist ein Rest, der ohnehin an die PM geht.
7. **Reihenfolge prüfen:** Die Klebestellen liegen dort, wo ein Tambour endet, also an kumulierten Papiermengen. Fällt eine solche Stelle in eine Stange, liegt die Klebestelle *in* dieser Stange. Der Bot sucht eine Reihenfolge der Tamboure, bei der keine Stange mehr als „Max. Klebestellen je Stange“ enthält. Bei bis zu 6 Tambouren probiert er alle Permutationen durch, darüber nutzt er Heuristiken (absteigend, aufsteigend, abwechselnd groß/klein). Der Rest-Tambour steht immer am Ende. Gibt es keine gültige Reihenfolge, ist die Kette ungültig.
7a. **Stumpen ohne eigene Stange:** Reicht das Papier einer Kette aus mehreren Tambouren für keine einzige Stange (k = 0), ist sie nur gültig, wenn die Stumpen *zusammen* mindestens die Klebegrenze erreichen (`X ≥ max Lp`). Dann werden sie aneinander und gemeinsam an den nächsten PM-Tambour geklebt: n Klebestellen (n − 1 untereinander, 1 an die PM), die alle in der ersten PM-Stange liegen, also n ≤ „Max. Klebestellen je Stange“. Ein Stumpen unter der Klebegrenze wird damit nur Ausschuss, wenn er sich weder in eine Kette mit Stangen noch mit anderen Stumpen zusammen an die PM kleben lässt.
8. **Kennzahlen der Kette:**

   | Kennzahl | Wert |
   |---|---|
   | Ausschuss | Rest, wenn er nicht geklebt wird, sonst 0 |
   | Klebestellen | (Tamboure in der Kette − 1) + 1, falls an die PM geklebt wird |
   | Abweichung | k · \|d − D\| |
   | Kleberest | Papier, das an die PM geht |

### 3.5 Exakte Optimierung: dynamische Programmierung über Teilmengen

Gesucht ist die beste **Zerlegung** aller Tamboure in Ketten. Die Zielfunktion ist

```
f[Menge][Klebestellen] = die K besten Zerlegungen (kleinster Gesamt-Ausschuss zuerst)
```

Bei Gleichstand gewinnt die kleinere Abweichung vom Soll, danach der kleinere Kleberest.

Rekursion: Für jede Menge *M* und jede Teilmenge *S ⊆ M*, die das niedrigste Element von *M* enthält, gilt:

```
f[M][a + b] = min( Kette(S) + f[M \ S][b] ),   a = Klebestellen von S
```

Die Bedingung „S enthält das niedrigste Element“ sorgt dafür, dass jede Zerlegung nur einmal gezählt wird. Die Laufzeit ist `O(3^m · S)`. Bei 12 Tambouren sind das rund 530 000 Teilmengen-Paare, was im Browser in etwa einer Sekunde durchläuft. Bei den üblichen 2–6 Stumpen geht es ohne spürbare Wartezeit. Das Ergebnis ist **beweisbar optimal** unter den Regeln von 5.4, nicht bloß eine Heuristik.

### 3.6 Welche Vorschläge angezeigt werden

Aus `f[alle][0 … 2m]` ergibt sich eine Kurve „Klebestellen ↔ Ausschuss“. Angezeigt werden nur die **Pareto-Punkte**: Eine Option mit mehr Klebestellen erscheint nur, wenn sie den Ausschuss um mehr als 0,5 % einer Stange senkt.

**Vorauswahl:** Der Bot wählt immer die Option mit den **wenigsten Klebestellen** vor, denn eine Klebestelle ist schlimmer als etwas mehr Ausschuss. Optionen mit mehr Klebestellen und weniger Ausschuss stehen daneben und lassen sich per Tipp auswählen.

Der Ausschuss wird als Restschwarte auf dem jeweiligen Tambour angezeigt. Die App rundet hier ab, damit z. B. 12,29 nicht als 12,3 erscheint und mit der Grenze verwechselt wird. Daneben steht der Anteil einer Soll-Stange.

### 3.7 Nächstbeste Aufteilungen

Der rechnerisch beste Plan ist in der Praxis nicht immer der klügste. Muss ein Stumpen dafür z. B. erst einige Minuten von einer Rollenschneidmaschine zur anderen gefahren werden, ist eine etwas schlechtere Aufteilung oft die bessere Wahl. Deshalb zeigt der Bot zur gewählten Anzahl Klebestellen neben dem Optimum die **nächstbesten Aufteilungen**. Wie viele, legt das Feld „Angezeigte Aufteilungen“ unter „Erweiterte Regeln“ fest: `K` = Optimum plus Alternativen, Standard 3, höchstens 10.

Dafür speichert die dynamische Programmierung je Zustand `(Menge, Klebestellen)` nicht nur die beste Lösung, sondern die **`K` besten** („k-best-DP“). Diese Liste ist sortiert nach derselben Reihenfolge wie beim Optimum: Ausschuss, dann Abweichung vom Soll, dann Kleberest. Beim Kombinieren `Kette(S) + f[M \ S][b]` wird jede der `K` Lösungen des Rests berücksichtigt. Weil die Listen sortiert sind, bricht die Schleife ab, sobald eine Kombination schlechter ist als der bisher `K`-beste Eintrag. Jede Lösung merkt sich, welche der `K` Lösungen des Rests sie benutzt. So lässt sich jeder Plan vollständig zurückverfolgen.

Weil jede Zerlegung nur über genau einen Weg entsteht (niedrigstes Element in S, siehe 5.5), sind die Pläne immer **verschiedene Aufteilungen**. Es sind auch wirklich die `K` besten, nicht nur beliebige gute. Gibt es mit der gewählten Anzahl Klebestellen weniger Aufteilungen, zeigt der Bot entsprechend weniger.

Auf jedem Knopf stehen:

- **die Ketten**, z. B. `T2 · T1+T4 · T3+T5`. So sieht man sofort, welche Stumpen zusammenkommen.
- **was die Alternative kostet**:

  | Anzeige | Bedeutung |
  |---|---|
  | `+x Stg. Ausschuss` | mehr Ausschuss, als Anteil einer Soll-Stange (angezeigt ab 0,5 % einer Stange) |
  | `gleicher Ausschuss · weiter vom Soll` | gleicher Ausschuss, die Stangen weichen aber stärker vom Soll ab |
  | `gleichwertig` | kein Unterschied in den Kennzahlen |

Antippen zeigt den kompletten Plan der Alternative, inklusive der PM-Wechselgrößen.

### 3.7a Einschränkungen („Was wäre wenn“)

Die Lage an der Maschine lässt sich als Einschränkungen eingeben (Bereich „Einschränkungen“ im Bot: Regel wählen, Tambour(e) bzw. Rollenschneider auswählen, hinzufügen). Der Bot rechnet damit exakt:

| Einschränkung | Wirkung in der Berechnung |
|---|---|
| A nicht mit B | Jede Kette, die A und B enthält, ist ungültig. |
| A mit B kleben | Jede Kette, die nur einen der beiden enthält, ist ungültig. |
| A allein | Jede Kette mit A und weiteren Tambouren ist ungültig. Ein Rest von A darf trotzdem an die PM. |
| A läuft zuerst | A steht in seiner Kette vorn und ist nie der Rest-Tambour am Ende. Höchstens ein solcher Tambour je Kette. |
| A auf Rollenschneider r + nicht umsetzen | Tamboure mit verschiedenem Rollenschneider dürfen nicht in eine Kette. Tamboure ohne Ort gelten als frei. Ein Stumpen bekommt seinen PM-Tambour auf seinem Rollenschneider. |
| max. n Klebestellen | Lösungen mit mehr Klebestellen werden nicht angeboten. |

Ungültige Ketten bekommen in der DP den Wert ∞. Gibt es keine gültige Aufteilung, meldet der Bot das.

### 3.8 Nächster Tambour an der PM: Wechselgröße

Reste über der Klebegrenze („Stumpen“) werden an einen frischen Tambour von der Papiermaschine geklebt. Die Frage ist, bei welcher Schwarte man den PM-Tambour wechseln muss, damit *Stumpen + neues Papier* genau volle Stangen auf Soll ergeben.

Für einen Stumpen mit Papier *g* und k Stangen gilt:

```
neues Papier  N = k · P − g
Wechsel-Schwarte  = schwForPaper(N, L_PM)      (L_PM = Ausschuss unten am PM-Tambour)
```

Die App listet die Werte für k = 1, 2, … bis zum max. Tambour-Ø. Dazu kommt die Zeile „Nur Kleberest“: die Schwarte, die der Stumpen allein auf dem neuen Tambour ergäbe.

**Mehrere Stumpen:** Standard ist **„Je Stumpen ein PM-Tambour“**. Jeder Stumpen bekommt einen eigenen PM-Tambour und damit eine eigene PM-Klebestelle. Die PM-Tamboure werden reihum auf die Rollenschneider verteilt: Stumpen 1 → RS 1, Stumpen 2 → RS 2, Stumpen 3 → RS 1 (übernächster PM-Tambour) usw. So werden keine nicht zueinander passenden Stumpen in einen Tambour gezwungen.

Als Ausweichlösung lässt sich **„Alle an einen PM-Tambour“** wählen. Dann werden die Stumpen nacheinander an einen PM-Tambour geklebt, wobei die Regel „Max. Klebestellen je Stange“ geprüft wird. Was nicht mehr passt, geht an den übernächsten PM-Tambour.

---

## 4. Schwarte ändern (`scCalc`, `distribute`, `editRow`)

**Aufgabe:** Eine neue Tambourschwarte ist vorgegeben, etwa weil der Tambour größer oder kleiner ausfällt. Gesucht sind neue Stangendurchmesser, die genau dieses Papier verbrauchen.

1. Zielpapier `A = paperFor(T)`.
2. Grenzen relativ zum Soll D. Die festen Werte skalieren mit der Einheit:

   | Grenze | Wert | Bedeutung |
   |---|---|---|
   | `lo` | D − 5 cm | Untergrenze |
   | `hi` | D + 3 mm | Stufe 1: normales Übermaß |
   | `hiAbs` | D + 5 mm | Stufe 2: absolutes Limit |

   Liegt A außerhalb von `[Σ n(lo²−H²), Σ n(hiAbs²−H²)]`, ist die Aufgabe unlösbar. Die App nennt dann die kleinste bzw. größte erreichbare Schwarte.

**Modus „Proportional“:** Alle freien Zeilen werden mit demselben Faktor *f* skaliert und auf `[lo, hi]` begrenzt:

```
d'(f) = clamp(d · f, lo, hi)
```

`Σ n · (d'(f)² − H²)` steigt monoton in *f*. Deshalb findet die App das passende *f* per **Bisektion** (100 Schritte). Die Begrenzung bewirkt Folgendes: Zeilen, die an eine Grenze stoßen, bleiben dort stehen, und die anderen übernehmen den Rest.

**Modus „Balance“:** Alle freien Zeilen bekommen denselben Durchmesser:

```
d_eq = √(A_rest / N_frei + H²)
```

**Stufe 2:** Reicht selbst „alle auf +3 mm“ nicht aus, werden alle freien Zeilen *gemeinsam* gleichmäßig über +3 mm bis höchstens +5 mm gefahren. So sticht keine einzelne Stange über das Normalmaß hinaus, solange andere noch Luft haben.

**Werte festsetzen:** Ändert man einen Wert in der Vorschau, wird die Zeile fixiert. Die übrigen freien Zeilen gleichen aus. Damit das immer lösbar bleibt, rechnet `editRow` vorher den erlaubten Bereich dieser Zeile aus:

```
v_min = √((A − A_fix − Σ_frei n(hiAbs² − H²)) / n + H²)
v_max = √((A − A_fix − Σ_frei n(lo² − H²))   / n + H²)
```

Eingaben außerhalb dieses Bereichs werden begrenzt, und die App zeigt einen Hinweis. Mindestens eine Zeile bleibt immer frei. Dafür wird bei Bedarf die älteste andere Fixierung gelöst.

---

## 5. Optimal-Einstellung (`optCalc`)

**Aufgabe:** Die Stangenanzahl bleibt gleich. Die *letzte* Stange soll so nah wie möglich an das Soll D kommen, aber nicht darüber. Die übrigen Stangen werden gleichmäßig angepasst und nie kleiner als `D − Toleranz` (5 cm).

1. Zielpapier `A = paperFor(T)`. Wurde die angezeigte Schwarte unverändert übernommen, rechnet die App mit dem exakten, ungerundeten Wert. Sonst würde die Anzeigerundung „Phantom-Papier“ erzeugen, das dann auf die Stangen verteilt würde.
2. Die letzte Stange braucht `lastA = D² − H²`.
3. Alle vorderen Stangen bekommen **dieselbe Änderung δ**, mindestens aber `D − Toleranz`. δ wird per Bisektion gesucht, bis gilt:

   ```
   Σ n · (max(d + δ, minD)² − H²) = A − lastA
   ```

   Gleiche Änderung statt gleichem Faktor bedeutet: Alle Zeilen behalten ihren Abstand zueinander, so wie man es an der Maschine einstellen würde.
4. **Rundung auf das Raster** (z. B. 0,1 oder 1). Jede vordere Zeile kann ab- oder aufgerundet werden. Bei bis zu 12 Zeilen probiert die App **alle 2ᴿ Kombinationen** durch und behält die, bei der die letzte Stange `≤ D` und am nächsten an D liegt:

   ```
   last = √(A − Σ n(dᵢ² − H²) + H²)
   ```

5. Reicht das Papier nicht für alle Stangen mit mindestens `D − Toleranz`, verteilt die App gleichmäßig auf alle Stangen (`√(A/N + H²)`) und zeigt eine Warnung.

---

## 5b. Laufmeter-Rechner (`lmCalc`, `fwCalc`, `feCalc`, `tsCalc`, `wvCalc`)

### Laufmeter ↔ Durchmesser

Bei gleichem Papier ist die Länge proportional zur Papierfläche. Aus einer bekannten Angabe (n₀ Stangen à Ø d₀ haben zusammen M₀ Laufmeter) folgt der Faktor Meter je Flächeneinheit und Stange:

```
p = M₀ / (n₀ · (d₀² − H²))
Laufmeter(n, d) = p · n · (d² − H²)
```

`H` kommt aus den Parametern. Faustregel: bei 125 cm und H = 10,6 macht 1 cm Ø etwa 1,6 % der Stangenlänge aus.

### Laufmeter je Sorte aus der Sortenwahl (`xRef`, `xMeters`)

In Parameter → Sortenwahl lassen sich beliebig viele Sorten hinterlegen, weil sich die Laufmeter je Sorte und Flächengewicht ändern: Name, Flächengewicht `g₀`, Laufmeter `M`, Anzahl Stangen `n` und optional Ø `d₀`. Wählt man im Laufmeter-Rechner („Bekannt“) oder im Stangen-Timer „Sortenwahl“ und die Sorte, wird automatisch umgerechnet:

```
m₁ = M / n                                  Laufmeter je Stange
m  = m₁ · g₀ / g                            anderes Flächengewicht g (gleiche Dichte: Länge ∝ 1 / g)
m  = m · (d² − H²) / (d₀² − H²)             anderer Ø d (nur wenn d₀ angegeben)
```

Beispiel (ausgedachte Werte): Sorte A, 60.000 m, 80 g/m², 3 Stangen, Ø 100 cm, H = 15 cm → 20.000 m je Stange; bei 70 g/m² 22.857 m; bei 70 g/m² und Ø 95 cm 20.577 m. Der Laufmeter-Rechner braucht dafür den Ø der Sorte; der Stangen-Timer kommt auch ohne Ø aus (dann gelten die Laufmeter je Stange für jeden Ø).

Eine Sorte lässt sich als **Standardsorte** festlegen; sie ist dann in allen Rechnern mit Sorten eingestellt. Gerechnet wird immer mit den aktuellen Laufmetern der gewählten Sorte, nicht nur mit ihrem Flächengewicht: Zwei Sorten mit gleichem g/m² können unterschiedlich viele Laufmeter je Stange haben. Von Hand geänderte Sortenwerte in einem Rechner sind als „Werte geändert“ gekennzeichnet und folgen der Sorte nicht mehr.

**Tab „Flächengewicht“ im Laufmeter-Rechner:** Sorte wählen (oder Flächengewicht `g₀`, Laufmeter `M`, Stangen `n₀` und Ø `d₀` von Hand eingeben), dann gesucht: Anzahl Stangen `n`, Ø `d` und Flächengewicht `g` (leer = `g₀`):

```
Laufmeter = n · (M / n₀) · g₀ / g · (d² − H²) / (d₀² − H²)
```

Beispiel (ausgedachte Werte): Sorte A (80 g/m², 60.000 m, 3 Stangen, Ø 100 cm, H = 15 cm), gesucht 4 Stangen à Ø 95 cm bei 70 g/m² → 82.309 m (20.577 m je Stange). „Als Sorte speichern“ legt die Werte unter einem Namen in der Sortenwahl ab; ein vorhandener Name wird überschrieben.

### Wechselvorgang errechnen (`wvCalc`, Hauptseite)

Tambourwechsel an der Aufrollung, alle Werte als Schwarte wie am Display. Nach dem Drücken läuft die PM während der Wechselsequenz weiter, es kommen `E = v · t / 60` Meter auf (`v` m/min, `t` s). Aus der Sorte kommt `p` (wie oben); Schwarte ↔ Meter: `m(s) = p · paperFor(s)`, `s(m) = schwForPaper(m / p)`.

```
Ziel m_Z  = m(Soll-Schwarte)  |  n · p · (d² − H²)
drücken   = s(m_Z − E) − δ
```

**Korrektur:** Mit gedrückter Display-Schwarte `P` und tatsächlich erreichter Schwarte `A` vom letzten Wechsel wird erwartet `A' = s(m(P) + E)`; die Abweichung `δ = A − A'` gilt als Versatz des Displays und wird beim nächsten Drücken abgezogen. Ohne `v`/`t` wird stattdessen `E = m(A) − m(P)` genommen. δ kann auch negativ sein: Liegt die erreichte Schwarte unter der gedrückten (`A < P`), zeigt das Display zu viel an, und es wird entsprechend später gedrückt. Ohne PM-Geschwindigkeit und Dauer geht das nicht, weil dann der Weg während der Sequenz nur aus `m(A) − m(P)` folgt und positiv sein muss.

**Flächengewicht:** `p` enthält den Faktor `g₀ / g`. Bei höherem Flächengewicht passen weniger Meter auf dieselbe Papierfläche, die Schwarte wächst je Meter also schneller. Das wirkt in jedem Schritt: Stangen à Ø → Laufmeter (`n · p · (d² − H²)`), Laufmeter → Schwarte (`s(m)`) und die Meter `E` der Wechselsequenz. Angenommen wird, dass die Dicke mit dem Flächengewicht wächst (gleiches Volumen); bei deutlich anderem Volumen passt eine eigene Sorte mit gemessenen Werten, kleine Abweichungen fängt die Korrektur auf.

**Sortenwechsel:** Für den nächsten Tambour kann eine neue Sorte gewählt oder ihre Werte (Flächengewicht, Laufmeter, Stangen, Ø) eingetragen werden; leere Felder nehmen den Wert der bisherigen Sorte. Damit wird auch der Fall erfasst, dass das Flächengewicht gleich bleibt, durch anderen Glättwerkdruck aber mehr oder weniger Laufmeter je Stange anfallen – `p_neu` kommt dann aus den Laufmetern der neuen Sorte. Die Korrektur `δ` wird mit der bisherigen Sorte gerechnet (so lief der letzte Wechsel), Ziel `m_Z`, die Meter `E` und der Drückpunkt mit `p_neu` der neuen Sorte: `drücken = s_neu(m_Z,neu − E) − δ`. Zum Vergleich steht dabei, wo mit der bisherigen Sorte gedrückt worden wäre. Schwereres Papier → Schwarte wächst je Meter schneller → früher drücken; leichteres → später.

**Laufzeit-Rechner (Tab 2):** Laufzeit eines Tambours `T` (Stunden, Minuten, optional Sekunden) und seine Größe (Laufmeter `M_T` oder Schwarte → `m(s)`) ergeben `v = M_T / T`. Damit: Laufzeit für `n` Stangen à `d` = `n · p · (d² − H²) / v`, für `L` Laufmeter = `L / v`, für `k` Tamboure = `k · T`. Ohne Größe wird `v` aus dem Tab „Wechselpunkt“ genommen.

### Laufmeter ↔ Tambourschwarte (`tsCalc`, Tab „Laufmeter ↔ Ø“, unten)

Aus der Sorte (wie bei der Fehlerstelle) kommt `p = M / n₀ · g₀ / g / (d₀² − H²)` Meter je Einheit Papierfläche. Laufmeter `T` → Schwarte `s = schwForPaper(T / p)` (ab Eisen, mit Wickelfaktor, ohne Ausschuss/Klebestellen), Tambour-Ø `K + 2·s`; umgekehrt `T = p · paperFor(s)`; aus Stangen `n` à `d`: `T = n · p · (d² − H²)`. „Aufteilen auf Stangen“ `k`: jede Stange `T / k` Meter, Ø `√(T / (k · p) + H²)`. Dazu `T / (p · (d₀² − H²))` Stangen à `d₀`.

### Fehlerstelle, Tambour noch an der PM: Wechselgröße (`feCalc`, Modus „Tambour noch an der PM“)

Der Fehler ist schon gewickelt (bei `X` m ab Eisen), der Tambour läuft noch. Die Wechselgröße `T` ist frei, deshalb kann der Fehler immer in einen Stangenwechsel gelegt werden: `k − 1` Stangen auf Soll (`S = p · (D² − H²)`), die k-te endet am Fehler, am liebsten in der Mitte `Dm`:

```
T_ideal(k) = X + (k − 1) · S + p · (Dm² − H²)
T_von(k)   = X + (k − 1) · S + p · (Dmin² − H²)
T_bis(k)   = X + (k − 1) · S + p · (Dmax² − H²)
```

Angezeigt wird dazu die Tambourschwarte `schwForPaper(T / p)`. Angezeigt werden k = 1, 2, … bis zum max. Tambour-Ø; liegt `T_ideal` darüber, wird bis zum Max gewechselt und der Ø der Fehler-Stange dafür angegeben.

Was nach dem Fehler bleibt (`X` Meter), hängt nicht von `T` ab. Die App prüft wie oben, ob es mit m Stangen in der Toleranz aufgeht, sonst ob alle auf `Dmax` mit einem Rest im Kern gehen (höchstens „Max. Rest im Kern“). Geht beides nicht, sagt sie, wie viel im Kern bleiben müsste (`X − m · p · (Dmax² − H²)`, als Schwarte) und wie viel für eine Stange mehr fehlt (`(m + 1) · p · (Dmin² − H²) − X`). Antippen übernimmt `T_ideal` als Laufmeter in den Modus „Tambour gewickelt“.

**Grafik:** Der Tambour wird als Querschnitt gezeichnet: Eisen, die Stangen als Ringe von außen nach innen (Radius `K/2 + schwForPaper(Rest / p)` an jedem Wechsel), der Rest im Kern und ein roter Ring beim Radius `K/2 + schwForPaper(X / p)` – dort liegt der Fehler.

**Stangen auf dem Tambour:** Ist eine Anzahl `N` vorgegeben, wird für jedes k die Zahl der Stangen nach dem Fehler `m = N − k` fest genommen und bewertet (wie oben: in Toleranz, auf Max mit Rest im Kern oder unter Min); Anzahlen, für die das Papier nach dem Fehler nicht reicht, fallen weg. `m = 0` (alles ab dem Fehler bleibt im Kern) wird nur gezeigt, wenn `X` weniger als eine halbe Soll-Stange ist, es über „Max. Rest im Kern“ erlaubt ist oder es sonst keine Möglichkeit gibt. Stangen unter Min sind rot gekennzeichnet. Möglichkeiten, bei denen eine Stange mehr als 5 cm unter `Dmin` oder über `Dmax` läge, entfallen in beiden Modi. Im Modus „Tambour gewickelt“ werden nur Fahrweisen mit genau `N` Stangen gezeigt.

**Ziel der Fehler-Stange:** Unter „Zusatz-Einstellungen“ kann ein Ø `Dz` eingegeben werden, bei dem die Stange mit dem Fehler enden soll; leer = Mitte `Dm`. In den Formeln oben steht dann `Dz` statt `Dm`. Liegt `Dz` unter `Dmin` oder über `Dmax`, wird trotzdem damit gerechnet, aber eine Warnung angezeigt. Ebenfalls dort lassen sich `Dmin` und `Dmax` selbst eintragen (leer = Soll − 5 cm bzw. Soll + 5 mm); Mitte, Bewertung und alle Prüfungen richten sich dann danach.

### Fehlerstelle im gewickelten Tambour: Fahrweise (`feCalc`, Tab „Fehlerstelle“)

Hier ist der Tambour schon gewickelt. Bekannt sind seine Laufmeter `T` (oder die Schwarte, umgerechnet über `paperFor`) und der Fehler bei `X` m ab Eisen. Beim Abwickeln von außen liegen `R = T − X` Meter vor dem Fehler und `X` Meter danach. Meter je Stange kommen aus der Sorte: `p = (M / n) · (g_Sorte / g) / (d_Sorte² − H²)`, eine Stange mit Ø `d` hat `p · (d² − H²)` Meter.

**Vor dem Fehler (k Stangen):** Die letzte dieser Stangen endet genau am Fehler, Ziel ist die Mitte `Dm` zwischen `Dmin = D − 5 cm` und `Dmax = D + 5 mm`, damit Schwankungen der Laufmeter Platz haben. Die k − 1 Stangen davor laufen gleich groß:

```
d_vor = √((R − p · (Dm² − H²)) / ((k − 1) · p) + H²)   (auf 1 mm gerundet, begrenzt auf Dmin … Dmax)
Fehler-Stange = R − (k − 1) · p · (d_vor² − H²)  → Ø
```

Gültig ist k, wenn die Fehler-Stange zwischen `Dmin` und `Dmax` liegt. Bewertet wird der Abstand von der Mitte (Anteil der halben Toleranz) plus die halbe Abweichung von `d_vor` vom Soll.

**Nach dem Fehler (m Stangen):** genauso, nur mit Ziel Soll `D` für die letzte Stange. Käme die letzte über `Dmax`, laufen die Stangen nach dem Fehler auf `Dmax` (so groß wie erlaubt) und der Rest bleibt im Kern (Bewertung 0,5 + 4 · Rest / Meter einer Soll-Stange). Reicht der Rest nicht für eine volle Stange, steht „unter Min“ dabei; diese Variante wird schlechter bewertet als Rest im Kern.

**Fahrweisen:** Die besten Anzahlen vor und nach dem Fehler werden kombiniert und nach der Summe der Bewertungen sortiert. Bei wenigen Stangen gibt es Lücken (k Stangen decken nur `k · p · (Dmin² − H²)` bis `k · p · (Dmax² − H²)` ab). Passt keine Anzahl, zeigt die App die Fahrweise mit allen Stangen gleich groß, die am nächsten an der Toleranz liegt, und sagt, um wie viel sie darüber oder darunter liegt.

**Nachrechnen:** Nach Stange i wird der Rest auf dem Tambour eingetragen. Der tatsächliche Ø dieser Stange ergibt sich aus der Differenz zum vorherigen Rest. Ist der Fehler noch nicht erreicht, werden die übrigen Stangen bis zum Fehler mit `R' = Rest − X` neu verteilt. Geht das mit der gleichen Anzahl nicht mehr, schlägt die App eine andere Anzahl vor. Nach dem Fehler wird der Rest auf die übrigen Stangen verteilt, die letzte wieder möglichst auf Soll.

**Rest im Kern:** Im Modus „Tambour gewickelt“ gibt es keine Grenze (`Mmax = ∞`); was im Kern bleibt, wird rot angezeigt. Am Rollenschneider wird von außen abgewickelt, die Stangen vor dem Fehler ändern sich dadurch nicht. Käme nach dem Fehler die letzte Stange über `Dmax`, laufen alle Stangen danach auf `Dmax` und der Rest `X − m · p · (Dmax² − H²)` bleibt im Kern. So bleibt so wenig wie möglich übrig. Fahrweisen, bei denen der Fehler ganz im Kern bleibt, gibt es nur, wenn `X` weniger als eine halbe Soll-Stange ist oder nach dem Fehler keine brauchbare Stange möglich ist: Dann werden `T − X` Meter auf Stangen verteilt (Bewertung mit Strafe 0,5 + 4 · X / Meter einer Soll-Stange). Im Modus „Tambour noch an der PM“ kann optional eine Schwarte `r` als Grenze eingetragen werden (`Mmax = p · paperFor(r)` Meter, leer = beliebig).

**Beispiel** (ausgedachte Werte): Sorte 60.000 m für 3 Stangen à Ø 100 cm, Hülse 15 cm, Tambour 150.000 m, Fehler bei 40.000 m, Soll 120 cm. Vor dem Fehler liegen 110.000 m: 3 Stangen à 116,6 cm, die 4. endet am Fehler bei Ø ≈ 117,8 cm (Mitte). Danach bleiben 40.000 m: 1 Stange à 115,0 cm und eine letzte von etwa 82,3 cm.

## 5c. Verschiedene Durchmesser – geringster Ausschuss (`dmCalc`)

### Aufgabe

Aus einem Tambour mit der verfügbaren Schwarte `S` sollen Stangen mit mehreren Soll-Ø `D₁ … Dₘ` (bis zu 6) gewickelt werden. Gesucht sind die Anzahlen `n₁ … nₘ`, bei denen am wenigsten Papier übrig bleibt. Angezeigt werden die 3 besten Möglichkeiten.

### Papier und erlaubte Bereiche

Das verfügbare Papier kommt wie überall aus `paperFor`. Ein optionaler Ausschuss unten am Tambour `a` geht als Verlustring `L = (K + 2a)² − K²` ab:

```
A = paperFor({K, F, L}, S)
```

Jeder Soll-Ø bekommt dieselbe Toleranz wie im Klebestellen-Bot: `loᵢ = Dᵢ − Untermaß`, `hiᵢ = Dᵢ + Übermaß` (Standard 5 cm bzw. 5 mm, Übermaß höchstens 5 mm). Eine Kombination `n` braucht

```
minU = Σ nᵢ · (loᵢ² − H²)      maxU = Σ nᵢ · (hiᵢ² − H²)      sollU = Σ nᵢ · (Dᵢ² − H²)
```

Sie ist möglich, wenn `minU ≤ A`. Der Rest ist `max(0, A − maxU)`. Ist der Rest 0, lässt sich das Papier genau aufbrauchen.

### Durchmesser wählen

Alle Stangen mit demselben Soll-Ø bekommen denselben Ø. Damit das Papier genau aufgeht, werden die Ø² linear zwischen Soll und Grenze verschoben, für alle Typen mit demselben Anteil `f`:

```
A ≥ sollU:  dᵢ² = Dᵢ² + f · (hiᵢ² − Dᵢ²),   f = (A − sollU) / (maxU − sollU)
A < sollU:  dᵢ² = Dᵢ² − f · (Dᵢ² − loᵢ²),   f = (sollU − A) / (sollU − minU)
```

So bleiben alle Ø in ihrem erlaubten Bereich. Bleibt trotzdem Rest, stehen alle auf `hiᵢ`.

### Suche und Reihenfolge

Die App probiert alle Anzahl-Kombinationen durch (Tiefensuche mit Abbruch, sobald `minU > A`). Eine feste Anzahl je Zeile wird übernommen. Mit „Jeden Ø mind. 1×“ ist jede Anzahl mindestens 1. Beim letzten Ø zählt die Suche von der größtmöglichen Anzahl abwärts und hört auf, sobald Rest entsteht, weil weniger Stangen dann nur noch mehr Rest ergeben. Sortiert wird nach

1. dem geringsten Rest,
2. der kleinsten größten Abweichung vom Soll (relativ zur jeweiligen Toleranz),
3. mehr Stangen.

Bei sehr vielen Kombinationen (über 1 Mio. Schritte) wird die Suche begrenzt und ein Hinweis angezeigt. Der Rest wird als Schwarte angegeben (`schwForPaper` ohne Verlustring) und als Anteil am Papier. „In den Rechner übernehmen“ schreibt die Stangen (Ø auf 0,01 gerundet) und den Ausschuss unten in den Hauptrechner, der dann wieder die verfügbare Schwarte ergibt.

## 5d. Kombibreite-Rechner (`kbCalc`)

### Wofür

Am Rollenschneider wird die Papierbahn des Tambours in mehrere Rollen nebeneinander geschnitten. Diese Aufteilung heißt **Kombi**, ihre Gesamtbreite **Kombibreite**. Die Kombibreite hat zwei Grenzen:

- **Maximale Kombibreite** `Wmax`: Ist die Kombi breiter, bleibt am Rollenschneider kein Randbeschnitt mehr. Die Ränder der Bahn sind dann nicht sauber geschnitten.
- **Schmalste Kombi** `Wmin`: Ist die Kombi schmaler, wird der Randbändel (der abgeschnittene Rand) zu breit und verstopft den Trichter zum Pulper.

Dazu kommt die Zahl der Messer: Jeder Rollenschneider kann nur eine bestimmte Anzahl Rollen nebeneinander schneiden. Diese **max. Rollen pro Kombi** `R` gelten immer, sonst würde der Rechner Kombis vorschlagen, die sich gar nicht fahren lassen.

Alles zwischen der Kombi und der maximalen Kombibreite ist Ausschuss. Der Rechner ist vor allem für den **Sorten- oder Flächengewichtswechsel** an der Papiermaschine gedacht: Ausschussrollen, die nachgefahren werden müssen, sollen in eine Kombi passen, bei der möglichst wenig Papier verloren geht.

### Eingaben

| Feld | Bedeutung |
|---|---|
| Schmalste Kombi (cm) | `Wmin`, untere Grenze der Kombibreite (leer = keine) |
| Maximale Kombibreite (cm) | `Wmax`, obere Grenze, Pflichtfeld |
| Max. Rollen pro Kombi | `R`, so viele Rollen kann der Rollenschneider mit seinen Messern höchstens schneiden, Pflichtfeld |
| Angezeigte Kombis | wie viele Kombis angezeigt werden (leer = 3, höchstens 20) |
| Rollenbreite (cm) | Breite `bᵢ` einer Rolle, bis zu 8 Zeilen, „+ Zeile hinzufügen“ |
| Anzahl | `rᵢ` Rollen dieser Breite, die auf jeden Fall in die Kombi sollen (leer = beliebig) |
| Jede Breite mind. 1× / Breite darf wegfallen | ob jede eingegebene Breite mindestens einmal vorkommen muss |

Die **Anzahl** ist keine Obergrenze: Passen mehr Rollen derselben Breite hinein und bleibt dadurch weniger Ausschuss, nimmt der Rechner sie dazu. Zeilen mit gleicher Breite werden zusammengefasst, ihre Anzahlen addiert.

### Rechenweg

Eine Kombi ist ein Satz Anzahlen `n₁ … nₘ`. Ihre Breite und der Ausschuss sind

```
W = Σ nᵢ · bᵢ
Ausschuss = Wmax − W
erlaubt, wenn Wmin ≤ W ≤ Wmax und Σ nᵢ ≤ R
Ausschuss in % = (Wmax − W) / Wmax · 100
fehlende Rollen = Σ max(0, rᵢ − nᵢ)
```

Gerechnet wird in 1/100 cm als ganze Zahlen, damit sich z. B. 3 × 70,5 cm genau zu 211,5 cm addieren und keine Rundungsfehler an den Grenzen entstehen. Die App sortiert die Breiten absteigend und probiert per Tiefensuche alle Anzahlen durch. Jede Breite bekommt höchstens so viele Rollen, wie bis `Wmax` noch Platz ist und wie bis `R` noch Messer frei sind. Bei der letzten Breite werden nur so viele der größten möglichen Anzahlen geprüft, wie Kombis angezeigt werden: Mehr Rollen machen die Kombi dort breiter, ohne eine Anzahl schlechter zu erfüllen, kleinere Anzahlen können also nie besser sein. Nach mehr als 2 Mio. Schritten wird die Suche begrenzt und ein Hinweis angezeigt.

### Rangfolge der Kombis

1. **Wenigste fehlende Rollen**: Kombis, in denen alle angegebenen Rollen vorkommen, stehen immer vorne, auch wenn eine andere Kombi weniger Ausschuss hätte.
2. **Wenigster Ausschuss**, also die breiteste Kombi.
3. **Weniger Rollen** bei gleicher Breite.

Gibt es weniger Kombis mit allen Rollen als angezeigt werden sollen, füllen Kombis mit fehlenden Rollen die Liste auf. Sie tragen den Hinweis „1 Rolle fehlt“ bzw. „x Rollen fehlen“. Erfüllt keine Kombi alle Anzahlen, steht darüber ein Hinweis.

### Anzeige

Jede Kombi zeigt die Kombibreite, den Ausschuss in cm und Prozent, einen Balken mit der Aufteilung (schraffiert = Ausschuss), die Rollen je Breite, die Rollenzahl („5 von max. 5“) und den Abstand zur schmalsten Kombi. Hinter jeder Breite mit Anzahl steht „Anzahl 2 ✓“, „Anzahl 1 + 2 zusätzlich“ oder „Anzahl 2 – fehlt 1“.

### Beispiel

Rollen 120 cm (Anzahl 2), 85 cm (Anzahl 1) und 70,5 cm (beliebig), Kombi 480 bis 510 cm, max. 5 Rollen pro Kombi, „Breite darf wegfallen“:

| Platz | Kombi | Breite | Ausschuss | Anzahl |
|---|---|---|---|---|
| 1 | 2 × 120 + 3 × 85 | 495 cm | 15 cm (2,9 %) | erfüllt, 85 cm 2× zusätzlich |
| 2 | 2 × 120 + 2 × 85 + 1 × 70,5 | 480,5 cm | 29,5 cm (5,8 %) | erfüllt |
| 3 | 3 × 120 + 2 × 70,5 | 501 cm | 9 cm (1,8 %) | 1 Rolle fehlt (85 cm) |

Platz 3 hat zwar den wenigsten Ausschuss, ihm fehlt aber die 85er-Rolle. Nur die ersten beiden Kombis enthalten alle angegebenen Rollen. Die Kombi 1 × 120 + 2 × 85 + 3 × 70,5 = 501,5 cm hätte noch weniger Ausschuss, braucht aber 6 Rollen und fällt deshalb weg. Bei max. 4 Rollen bleibt nur 4 × 120 = 480 cm (1 Rolle fehlt).

Lassen sich die Anzahlen gar nicht unterbringen, z. B. 150 cm (Anzahl 2) und 100 cm (Anzahl 2) bei 380 bis 400 cm (zusammen 500 cm), zeigt der Rechner die Kombis mit den wenigsten fehlenden Rollen: 2 × 150 + 1 × 100 = 400 cm ohne Ausschuss, 1 Rolle fehlt.

### Wenn keine Kombi passt

Liegt überhaupt keine Kombi zwischen `Wmin` und `Wmax`, sucht die App bis `Wmax + größte Breite` die nächstliegenden Kombis, die alle angegebenen Rollen enthalten und höchstens `R` Rollen haben:

- **Zu schmal**: die breiteste Kombi unter `Wmin`, angezeigt als „x cm unter der schmalsten Kombi“,
- **Zu breit**: die schmalste Kombi über `Wmax`, angezeigt als „x cm über der maximalen Kombibreite“.

Beispiel: 200 cm (Anzahl 3) bei 300 bis 320 cm ergibt „Zu breit · 600 cm, 280 cm über der maximalen Kombibreite“ und den Hinweis, dass die angegebenen Rollen zusammen schon 600 cm breit sind. Dann hilft nur, die Anzahl zu verringern, die Rollen auf mehrere Kombis zu verteilen oder andere Breiten dazuzunehmen. Sind schon mehr Rollen angegeben als `R` (z. B. Anzahl 3 bei max. 2 Rollen), sagt der Rechner das direkt.

### Grenzen

Der Rechner plant eine einzelne Kombi. Er verteilt keine Auftragsmenge auf mehrere Kombis. Messerabstände, Mindestbreiten je Rolle und die Zugabe auf die Hülsenbreite rechnet er nicht ein: Sollen sie berücksichtigt werden, die Rollenbreiten mit Zugabe eingeben. Die Ergebnisse werden in der History gespeichert (Filter „Kombibreite“).

## 5e. Formatstellungen in Tonnen (`kfCalc`, Tab 2 im Kombibreite-Rechner)

### Wofür
Ein Auftrag in Tonnen je Rollenbreite (z. B. 100 t à 126 cm, 120 t à 95 cm, 80 t à 84 cm, 31 cm „Rest nach Anfall“) wird auf mehrere Formatstellungen aufgeteilt – so wie in der Papiermacher-Prüfung.

### Eingaben
Arbeitsbreite unbeschnitten `W`, Randbändel je Seite `R` (Standard 2 cm), optional max. Rollen pro Kombi, Rollenbreiten mit Bedarf in t. Leerer Bedarf = „Rest nach Anfall“ (füllt nur auf).

### Rechenweg
- Nutzbare Breite = `W − 2·R`, Randbeschnitt einer Formatstellung = `W − belegte Breite`.
- Jede Formatstellung macht genau eine bestellte Breite fertig (Hauptbreite):
  `Gewicht je cm = offene Tonnen der Hauptbreite ÷ (Anzahl × Breite)`.
- Jede andere Breite bekommt `Anzahl × Breite × Gewicht je cm`, der Rand `Randbeschnitt × Gewicht je cm`. Mitgelaufene Tonnen werden (auf kg gerundet, wie auf dem Papier) von der Bestellung abgezogen; mehr als bestellt ist nicht erlaubt.
- Gesucht werden alle Reihenfolgen und alle Formatstellungen, in die keine weitere Rolle mehr passt.

### Rangfolge (Lehrbuch-Regel)
In jeder Formatstellung hat die Hauptbreite die meisten Rollen, und unter den möglichen Formatstellungen wird die mit dem kleinsten Randbeschnitt genommen. Sortiert nach Randabfall gesamt (auf kg gleich → mehr Rollen der Hauptbreiten zuerst). Die rechnerisch beste Aufteilung ohne diese Regel wird zusätzlich aufklappbar gezeigt, wenn sie weniger Randabfall hat.

### Beispiel (Beispiel Nr. 26)
605 cm, 2 cm Randbändel: 4 × 126 + 95 (Rand 6 cm, 0,198413 t/cm) → 6 × 84 + 95 (Rand 6 cm, 0,158730 t/cm) → 6 × 95 + 31 (Rand 4 cm, 86,072 t ÷ 570 = 0,151004 t/cm). Randabfall 1,190 + 0,952 + 0,604 = **2,747 t**. Ohne Lehrbuch-Regel wären 2,641 t möglich.

## 5f. Stangen-Timer (`stProfile`, `stNow`)

### Wofür
Dritter Tab in den **RSM Tools**. Eine Stange am Rollenschneider ohne fliegenden Wechsel virtuell mitwickeln: Fortschritt, aktueller Ø, Restzeit und Uhrzeit, wann sie fertig ist.

### Rechenweg
- Laufmeter `L`: Eingabe oder aus der Referenzstange des Laufmeter-Rechners: `L = M_ref ÷ (n_ref · (D_ref² − H²)) · (D² − H²)`.
- Lineare Rampen: Hochrampe `t_u` (0 → v), Abrampe `t_d` (v → 0). Meter in den Rampen `v · (t_u + t_d) / 2`.
- Reicht `L` dafür nicht, wird die Spitzengeschwindigkeit `v_p = √(2·L·v / (t_u + t_d))` (gleiche Beschleunigung, Dreiecksprofil).
- Gewickelte Meter `m(t)` aus dem Trapez-/Dreiecksprofil, Ø jetzt `d = √(H² + (D² − H²) · m / L)`.
- Der Start wird als Zeitstempel gespeichert; der Timer läuft deshalb auch bei geschlossener App weiter. „Schon gewickelt“ setzt den Start an die passende Stelle im Profil.
- „Läuft schon bei Ø `d₀`“ (Stange schon auf voller Geschwindigkeit): schon gewickelt `m₀ = L · (d₀² − H²) / (D² − H²)`, Start mit voller Geschwindigkeit; liegt `m₀` laut Profil noch in der Hochrampe, wird der Rest ohne Hochrampe gerechnet, liegt er schon in der Abrampe, läuft der Timer dort weiter.
- Hochrechnung „Anzahl Stangen“ `n` mit „Wechselzeit je Stange“ `W`: gesamt `n · T + (n − 1) · W` (`T` = Laufzeit ab Stillstand). Läuft eine Stange, zählt sie als erste: fertig um `jetzt + Rest + (n − 1) · (T + W)`. Beispiel 5 Stangen à 13:31, 2 min Wechsel: 1:15:35.
- Vergleich „Andere Geschwindigkeit“ `v₂` (bei `n` Stangen `n`-fach): dieselbe Stange (Laufmeter, Rampenzeiten) wird mit `v₂` durchgerechnet; angezeigt wird `T(v₂) − T(v)` der Laufzeit ab Stillstand in Minuten – grün = schneller, rot = langsamer (unter 3 s: gleich schnell). Beispiel 29.003 m, Rampen je 115 s: 2.500 m/min 13:31, 2.300 m/min 14:32 → 1,0 min langsamer.

### Beispiel
2.500 m/min, Rampen je 115 s, 29.003 m: 4.792 m in den Rampen, 9:41 min volle Geschwindigkeit, gesamt 13:31 min.

## 5g. RSM Tools: Zugabe Messereinstellung und Hülsenbreite (`mzZugabe`, `updateMesser`, `updateZugabe`)

### Wofür
Am Rollenschneider (RSM) werden die Messer von Hand mit dem Maßband gestellt. Schneidet man genau auf die Rollenbreite, wird die fertige Rolle etwas zu schmal. Deshalb kommt auf jede Rollenbreite eine kleine Zugabe in Millimetern. Der Button **RSM Tools** öffnet ein Fenster mit drei Tabs: **Messer** (Messereinstellung), **Hülse** (Hülsenbreite) und **Stangen-Timer** (Kapitel 5f).

### Rechenweg Messereinstellung
- Die Zugabe kommt aus einer Tabelle Rollenbreite → Zugabe. Standardwerte: 35 und 45 cm → 0,5 mm, 63 cm → 0,9 mm, 70 cm → 1 mm, 105 cm → 1,5 mm, 126 cm → 1,8 mm, 140 cm → 2 mm, 160 cm → 2,1 mm, 189 cm → 2,4 mm, 210 cm → 2,5 mm, 222 cm → 2,6 mm, 270 cm → 2,7 mm. Bis 140 cm entspricht das genau 1 mm je 70 cm Breite, darüber flacht die Kurve ab.
- Zwischen zwei Tabellenpunkten `(b₁, z₁)` und `(b₂, z₂)` wird linear interpoliert: `z = z₁ + (z₂ − z₁) · (b − b₁) / (b₂ − b₁)`.
- Unter dem kleinsten bzw. über dem größten Tabellenwert gilt dessen Zugabe; die Zeile bekommt einen Hinweis (*).
- Die Zugabe wird auf 0,1 mm gerundet. Messermaß = Rollenbreite + Zugabe (in cm mit zwei Nachkommastellen).
- Mehrere Rollen: Kombi mit Zugabe = Summe aller Messermaße. **Ab 1. Messer** zeigt die Position jedes Messers als laufende Summe der Messermaße, wenn alles von einer Stelle aus gemessen wird.
- Die Tabelle lässt sich im Fenster anpassen (Werte ändern, hinzufügen, löschen) und wird auf dem Gerät gespeichert; „Standardwerte wiederherstellen“ setzt sie zurück.

### Rechenweg Hülsenbreite
Zugabe = Hülsenbreite × Promille / 1000, z. B. 140 cm × 2,0 ‰ = 2,8 mm → 140,28 cm.

### Beispiel
2 × 126 cm + 95 cm: 126 cm → 1,8 mm → 126,18 cm. 95 cm liegt zwischen 70 cm (1 mm) und 105 cm (1,5 mm): 1 + 0,5 · 25 / 35 = 1,36 → 1,4 mm → 95,14 cm. Kombi 347,50 cm (5,0 mm Zugabe). Messer ab dem ersten: 0 – 126,18 – 252,36 – 347,50 cm. 180 cm liegt zwischen 160 cm (2,1 mm) und 189 cm (2,4 mm): 2,1 + 0,3 · 20 / 29 = 2,31 → 2,3 mm → 180,23 cm.

## 6. Rundung und Toleranzen

- Alle Ergebnisse werden auf eine Nachkommastelle angezeigt. Intern rechnet die App ungerundet weiter, damit sich Rundungsfehler nicht aufsummieren.
- Stangendurchmesser im Klebestellen-Bot liegen auf einem 1-mm-Raster (0,1 cm). Wenn Papier verbraucht wird, rundet die App ab, damit nie mehr Papier verplant wird, als vorhanden ist.
- Die festen Grenzen sind in cm hinterlegt und werden über die Einheit umgerechnet:

  | Einheit | Faktor |
  |---|---|
  | `mm` | × 10 |
  | `cm` | × 1 |
  | `m` | × 0,01 |

## 7. Grenzen des Modells

- Das Modell setzt eine gleichmäßige Papierdicke und Wickeldichte voraus. Abweichungen fängt der Korrekturfaktor F global ab, nicht je Lage.
- Stangen mit unterschiedlicher Hülse in einer Rechnung sind nicht vorgesehen.
- Der Klebestellen-Bot rechnet mit bis zu 12 Abriss-Tambouren gleichzeitig. Darüber wäre die exakte Optimierung zu langsam.

---

## 8. Aufbau der App: HTML, Script und Technik

Dieses Kapitel erklärt alles, was nichts mit Papier und Schwarte zu tun hat: wie die Datei aufgebaut ist, wie sie Daten speichert, übersetzt, offline läuft und wie daraus Webseite, Offline-Datei und Android-App werden.

### Eine einzige Datei

Die ganze App steckt in **einer Datei `index.html`** – ohne Framework, ohne Build-Schritt, ohne externe Bibliotheken. Sie besteht aus drei Teilen in fester Reihenfolge:

1. **`<head>`** mit Meta-Angaben (Titel, Beschreibung, Open Graph für Vorschaubilder), dem Link auf `manifest.json` und zwei kleinen Skripten, die *vor* dem Zeichnen laufen: eines übernimmt beim Umzug von einer alten Adresse gespeicherte Werte (`#import=` im Link), das andere setzt Design und Schriftgröße sofort, damit beim Laden nichts aufflackert.
2. **`<style>`** mit dem gesamten CSS. Farben laufen über CSS-Variablen (`--bg`, `--card`, `--text`, `--accent` …). Jedes Design ist nur ein Block `html[data-theme="…"] { … }`, der diese Variablen überschreibt, plus ein paar Sonderregeln.
3. **`<body>`** mit dem HTML: Kopfzeile, die Bereiche der Hauptseite als `<section data-sec="…">` und alle Rechner als Dialoge `<div class="dlg" id="…Dlg">`. Am Ende steht **ein einziges `<script>`** mit dem ganzen JavaScript.

Bilder (Icons, Design-Vorschauen, Buttons) liegen im Ordner `img/`. Alles andere – auch die Rechner – ist Text in `index.html`.

### Hauptseite und Dialoge

Die Hauptseite ist eine Liste von Bereichen (`section`). Jeder hat oben rechts einen Griff (`.mv`), mit dem man ihn verschieben kann; die Reihenfolge landet in `state.secOrder`. Kommt mit einem Update ein neuer Bereich dazu, wird er hinter seinen Vorgänger aus der Standard-Reihenfolge gesetzt, damit eigene Anordnungen erhalten bleiben.

Jeder Rechner ist ein Dialog: ein Vollbild-Hintergrund `.dlg` mit einer Karte `.dlg-card`. Geöffnet wird er, indem die Klasse `on` gesetzt wird; ein Klick auf den Hintergrund oder „Schließen“ nimmt sie wieder weg. Rechner mit mehreren Teilen haben Tabs (`.seg` mit `data-tab`), die nur Bereiche ein- und ausblenden (`hidden`). Unter jedem Rechner-Dialog wird automatisch ein Link „Rechenweg“ auf die passende Seite dieser Doku eingefügt.

### Daten: alles im Gerät

Es gibt **keinen Server-Speicher und kein Konto**. Alle Eingaben stehen in einem Objekt `state`, das bei jeder Änderung als JSON in den `localStorage` des Browsers geschrieben wird (Schlüssel `tambourcalc-v1`). Beim Start wird es wieder gelesen. Die History (errechnete Ergebnisse) liegt getrennt unter `reelcalculator-history`.

Das Muster ist überall gleich:

- Ein Eingabefeld hat einen Eintrag in einer Liste wie `[['feX', 'x'], …]` (Feld-ID → Schlüssel im Zustand).
- Ein `input`-Ereignis schreibt den Wert in den Zustand, speichert und ruft die Rechenfunktion (`…Calc`) auf.
- Eine `…Fill`-Funktion schreibt beim Öffnen die gespeicherten Werte zurück in die Felder.

Ändert sich das Format, gibt es kleine Übergänge im Code (z. B. eine alte einzelne Sorte wird zur Liste `state.xlms`). So bleiben gespeicherte Werte über Updates hinweg erhalten.

### Zahlen

Eingaben werden mit `num()` gelesen: Komma oder Punkt, leere Felder ergeben `NaN`, sodass „nicht ausgefüllt“ von „0“ unterscheidbar bleibt. Ausgaben formatiert `fmt(x, Stellen)` passend zur Sprache (Deutsch: `1.234,5`, Englisch: `1234.5`). Die Einheit (cm, mm, Zoll …) kommt aus den Parametern und wird über `unitScale()` auf Toleranzen und Raster umgerechnet.

### Deutsch und Englisch

Die App ist auf Deutsch geschrieben. Für Englisch gibt es zwei Wege:

- **Feste Texte** im HTML werden über eine Tabelle `I18N = { "Deutscher Text": "English text", … }` übersetzt. Eine Funktion läuft beim Umschalten über alle Textknoten und Attribute (`placeholder`, `title`, `aria-label`, `alt`) und ersetzt exakte Treffer. Ein Beobachter (`MutationObserver`) übersetzt auch alles, was später ins DOM kommt.
- **Berechnete Texte** im Script werden direkt zweisprachig geschrieben: `L('deutsch', 'english')` gibt je nach eingestellter Sprache den einen oder anderen Text zurück.

Darum braucht jeder neue Text entweder einen Eintrag in `I18N` oder ein `L(…)`.

### Designs, Schrift und Layout

Die Designs (z. B. Slate, Ocean, Midnight, Daylight, Neon, Glass …) sind reine CSS-Variablen-Sätze, gewählt über `data-theme` am `<html>`. Die Schriftgröße setzt einen Faktor auf die Grundschrift. Beides wird gespeichert und schon im `<head>` gesetzt.

### Neuigkeiten

Die Liste `NEWS` im Script enthält für jede Version Datum und Punkte auf Deutsch und Englisch, die neueste zuerst. Ist die oberste Version neuer als die zuletzt gesehene, erscheint ein Punkt am Knopf „Neu“.

### Grafiken

Die Tambour-Grafik bei der Fehlerstelle ist **SVG**, das als Text zusammengesetzt wird: konzentrische Kreise mit `stroke-width` als Ringdicke, Farben aus den CSS-Variablen, damit sie zu jedem Design passen. Es gibt keine Bildbibliothek.

### Offline: PWA mit Service Worker

`manifest.json` macht die Seite installierbar (Name, Icons, Farben). `sw.js` ist ein **Service Worker**:

- Beim Installieren legt er `index.html`, das Manifest und alle Bilder in einen Cache mit Versionsnamen (`CACHE = 'reelcalculator-vNNN'`).
- Bei jeder Anfrage versucht er zuerst das Netz (damit Updates sofort ankommen) und fällt ohne Netz auf den Cache zurück.
- Bei einer neuen Version wird der Name hochgezählt; beim Aktivieren löscht er alte Caches.

Nach dem ersten Öffnen funktioniert die App deshalb auch ohne Verbindung.

### Offline-Datei

Für Rechner, die die Webseite nicht erreichen können, gibt es eine **einzelne HTML-Datei**: Ein kleines Skript bettet alle Bilder aus `img/` als Base64 (`data:`-URLs) direkt in `index.html` ein und entfernt den Manifest-Link. Die Datei läuft per Doppelklick im Browser, ohne Server.

### Android-App

Die APK ist eine schlanke Hülle um dieselbe `index.html`:

- `MainActivity.java` öffnet ein **WebView** mit JavaScript und DOM-Speicher (für `localStorage`) und lädt `index.html` aus den App-Assets. Externe Links (z. B. Rechenwege) öffnen den normalen Browser.
- `android/build.sh` baut ohne Gradle direkt mit den Android-Werkzeugen: `aapt2` (Ressourcen und Manifest), `javac` + `d8` (Java → Dex), `zipalign` und `apksigner` (Signatur mit eigenem Schlüssel). Versionsnummer und -name werden beim Aufruf übergeben.

### Rechenweg-Seiten

`build-docs.py` erzeugt aus diesem Dokument (und der englischen Fassung) die Seiten unter `/rechenwege/` und `/calculations/`: Markdown wird nach HTML umgewandelt, die `##`-Kapitel werden zu Seiten zusammengefasst, dazu Navigation, Sprachumschalter, `sitemap.xml` und die Kapitel-Links im Bereich „Über den Tambour Rechner“. Impressum und Datenschutz kommen aus einem eigenen Skript.

### Deploy

`deploy-web.sh` ruft `build-docs.py` auf und kopiert `index.html`, `sw.js`, Manifest, Bilder und die erzeugten Seiten auf den Webserver (nginx mit TLS). Danach werden Suchmaschinen per IndexNow über geänderte Seiten informiert. Für jede Version:

1. Eintrag in `NEWS`, Cache-Name in `sw.js` hochzählen.
2. Rechenweg-Seiten bauen, Offline-Datei bauen.
3. Web deployen, APK bauen.
4. Änderungen ins GitHub-Repository und ein Release mit der APK.

### Datenschutz im Code

Die App rechnet vollständig im Gerät. Es gibt keine Analyse-Skripte, keine Cookies, keine Schriften oder Bibliotheken von fremden Servern. Gespeicherte Werte verlassen das Gerät nicht.

