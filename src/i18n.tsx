import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode } from "react";

export type Language = "de" | "en";
type TranslationVars = Record<string, string | number>;
export type Translate = (key: string, vars?: TranslationVars) => string;

const en: Record<string, string> = {
  Rechner: "Calculator",
  Anleitung: "Guide",
  FAQ: "FAQ",
  Entwürfe: "Drafts",
  "Lokal gespeichert": "Saved locally",
  Sprache: "Language",
  "Dunkles Design aktivieren": "Enable dark mode",
  "Helles Design aktivieren": "Enable light mode",
  "INTERAKTIVER FINANZRECHNER": "INTERACTIVE FINANCE CALCULATOR",
  "Sankey-Diagramm erstellen": "Create Sankey diagram",
  erstellen: "create",
  "Visualisiere, wie dein Geld fließt – von den Einnahmen bis zu den Ausgaben.":
    "Visualize how your money flows – from income to expenses.",
  "Sankey-Diagramm": "Sankey diagram",
  "Ein- und Ausgaben auf einen Blick": "Income and expenses at a glance",
  "Deine Finanzen": "Your finances",
  "Beträge pro Monat": "Amounts per month",
  "Standardwerte zurücksetzen": "Reset to defaults",
  Einkommen: "Income",
  Einnahmen: "Income",
  Ausgaben: "Expenses",
  "Position hinzufügen": "Add position",
  "Unterposition hinzufügen": "Add subposition",
  "Ausgabe hinzufügen": "Add expense",
  "Höhe des Charts selbst bestimmen": "Set chart height yourself",
  "Höhe des Flussdiagramms": "Flow diagram height",
  "Bestimmt die Höhe des Diagramms unabhängig von den Positionen.":
    "Determines the diagram height independently of the positions.",
  "Zum Sortieren ziehen · Unterpositionen auch in andere Kategorien":
    "Drag to sort · Subpositions can also be moved to other categories",
  "DEINE ÜBERSICHT": "YOUR OVERVIEW",
  "Entwürfe speichern und laden": "Save and load drafts",
  Budget: "Budget",
  Übrig: "Remaining",
  Fehlbetrag: "Shortfall",
  "Live-Vorschau": "Live preview",
  "Permalink kopieren": "Copy permalink",
  Aufschlüsselung: "Breakdown",
  "Betrag & Anteil": "Amount & share",
  Betrag: "Amount",
  Anteil: "Share",
  Summe: "Total",
  Unterpositionen: "Subpositions",
  "Noch keine Positionen": "No positions yet",
  "Verbleibendes Budget": "Remaining budget",
  "Trage ein Einkommen oder eine Ausgabe ein, um das Diagramm zu sehen.":
    "Enter an income or expense to see the diagram.",
  "Noch keine Geldflüsse": "No money flows yet",
  "Geldflüsse einfach verständlich machen": "Make money flows easy to understand",
  "In drei Schritten zu deinem persönlichen Sankey-Diagramm.":
    "In three steps to your personal Sankey diagram.",
  "SO FUNKTIONIERT’S": "HOW IT WORKS",
  "Einnahmen auflisten": "List your income",
  "Gehalt, Kapitalerträge oder Selbstständigkeit: Trage alle Quellen deiner Einnahmen ein.":
    "Salary, investment income or self-employment: enter all your income sources.",
  "Ausgaben strukturieren": "Structure your expenses",
  "Nutze eine oder zwei Ebenen, um Ausgaben nach Themen und Unterpositionen zu sortieren.":
    "Use one or two levels to sort expenses by topic and subposition.",
  "Diagramm teilen": "Share your diagram",
  "Lade dein Diagramm als Bild herunter oder kopiere einen Permalink für deine Übersicht.":
    "Download your diagram as an image or copy a permalink for your overview.",
  "HÄUFIGE FRAGEN": "FREQUENTLY ASKED QUESTIONS",
  "Gut zu wissen": "Good to know",
  "Was ist ein Sankey-Diagramm?": "What is a Sankey diagram?",
  "Ein Sankey-Diagramm stellt Mengenflüsse dar. Die Dicke der Balken zeigt, wie hoch der Geldbetrag ist – von der Quelle bis zum Ziel.":
    "A Sankey diagram shows flows of quantities. The thickness of the bars represents the amount of money from source to destination.",
  "Wie kann ich Ausgaben in zwei Ebenen darstellen?":
    "How can I display expenses in two levels?",
  "Füge einer Ausgabe eine Unterposition hinzu. Der Betrag der übergeordneten Kategorie wird dann automatisch aus ihren Unterpositionen berechnet.":
    "Add a subposition to an expense. The parent category amount is then automatically calculated from its subpositions.",
  "Kann ich mein Diagramm herunterladen?": "Can I download my diagram?",
  "Ja. Öffne das Hamburger-Menü oben rechts im Diagramm und wähle PNG, JPEG oder SVG.":
    "Yes. Open the hamburger menu at the top right of the diagram and choose PNG, JPEG or SVG.",
  "Lokaler Sankey-Rechner · Keine Finanzberatung": "Local Sankey calculator · No financial advice",
  "Deine Daten bleiben lokal in deinem Browser": "Your data remains local in your browser",
  "Entwürfe & Backup": "Drafts & backup",
  "Entwürfe-Dialog schließen": "Close drafts dialog",
  "Speichere deinen aktuellen Stand unter einem Namen und lade ihn später wieder. JSON-Dateien eignen sich für Backups und den Austausch zwischen Geräten.":
    "Save your current state under a name and load it later. JSON files are suitable for backups and sharing between devices.",
  "Aktuellen Stand speichern": "Save current state",
  "Name des neuen Entwurfs": "Name of the new draft",
  "z. B. Monatsbudget Januar": "e.g. monthly budget January",
  Speichern: "Save",
  "Gespeicherte Entwürfe": "Saved drafts",
  "Noch keine Entwürfe gespeichert.": "No drafts saved yet.",
  Laden: "Load",
  "JSON-Backup": "JSON backup",
  "Exportiere den aktuellen Stand oder alle gespeicherten Entwürfe als JSON-Datei.":
    "Export the current state or all saved drafts as a JSON file.",
  "Aktuellen Stand exportieren": "Export current state",
  "Alle Entwürfe exportieren": "Export all drafts",
  "JSON importieren": "Import JSON",
  "JSON-Datei importieren": "Import JSON file",
  "Permalink teilen": "Share permalink",
  "Permalink-Dialog schließen": "Close permalink dialog",
  "Der Browser erlaubt den automatischen Kopiervorgang nicht. Du kannst den Link unten markieren und kopieren.":
    "The browser does not allow automatic copying. You can select and copy the link below.",
  Verstanden: "Got it",
  "Hinweis schließen": "Dismiss notification",
  Hauptnavigation: "Main navigation",
  "Darstellung des Diagramms": "Diagram display",
  "Summe der Unterpositionen": "Sum of subpositions",
  "Zum Sortieren ziehen oder mit den Pfeiltasten verschieben":
    "Drag to sort or move with the arrow keys",
  "Namen speichern": "Save name",
  "Ändern abbrechen": "Cancel editing",
  "Namen ändern": "Edit name",
  "Preset-Farben": "Preset colors",
  "Farbe {color} auswählen": "Select color {color}",
  "Sankey-Diagramm der monatlichen Ein- und Ausgaben":
    "Sankey diagram of monthly income and expenses",
  Geldflüsse: "Money flows",
  "Diagramm-Menü": "Diagram menu",
  "PNG-Bild herunterladen": "Download PNG image",
  "JPEG-Bild herunterladen": "Download JPEG image",
  "SVG-Vektorgrafik herunterladen": "Download SVG vector image",
  "Name von {label} ändern": "Edit name of {label}",
  "Farbe für {name}": "Color for {name}",
  "Betrag für {name}": "Amount for {name}",
  "{name} löschen": "Delete {name}",
  "{name} sortieren": "Sort {name}",
  "Entwurf „{name}“ gespeichert": "Draft “{name}” saved",
  "Entwurf „{name}“ aktualisiert": "Draft “{name}” updated",
  "Entwurf „{name}“ geladen": "Draft “{name}” loaded",
  "Entwurf gelöscht": "Draft deleted",
  "Bitte gib dem Entwurf einen Namen": "Please give the draft a name",
  "JSON-Export gestartet": "JSON export started",
  "JSON-Import geladen": "JSON import loaded",
  "JSON-Datei konnte nicht importiert werden": "The JSON file could not be imported",
  "{count} Entwürfe importiert": "{count} drafts imported",
  "Du hast nach allen Ausgaben noch {amount} übrig.": "You have {amount} left after all expenses.",
  "Deine Ausgaben übersteigen dein Einkommen um {amount}.":
    "Your expenses exceed your income by {amount}.",
  "Dein Einkommen und deine Ausgaben sind genau ausgeglichen.":
    "Your income and expenses are exactly balanced.",
  "Trage deine ersten Ein- und Ausgaben ein, um dein Diagramm zu erstellen.":
    "Enter your first income and expenses to create your diagram.",
  "Standardwerte wiederhergestellt": "Default values restored",
  "Diagramm aktualisiert": "Diagram updated",
  "Link konnte nicht kopiert werden": "The link could not be copied",
  "Permalink kopiert": "Permalink copied",
  "Export als {type} gestartet": "Export as {type} started",
  "{source} zu {target} verschoben": "{source} moved to {target}",
};

function translate(key: string, language: Language, vars?: TranslationVars): string {
  let translated = language === "en" ? en[key] ?? key : key;
  if (vars) {
    Object.entries(vars).forEach(([name, value]) => {
      translated = translated.replaceAll(`{${name}}`, String(value));
    });
  }
  return translated;
}

interface I18nContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
}

const I18nContext = createContext<I18nContextValue | null>(null);
const LANGUAGE_KEY = "patte:language";
const LEGACY_LANGUAGE_KEYS = ["cashflow:language", "cashflow-studio:language", "finanzflussdiagramm:language"];

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window === "undefined") return "de";
    try {
      const stored = window.localStorage.getItem(LANGUAGE_KEY) ??
        LEGACY_LANGUAGE_KEYS.map((key) => window.localStorage.getItem(key)).find(Boolean);
      return stored === "de" ? "de" : "en";
    } catch {
      return "de";
    }
  });

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = language === "en" ? "patte – Create Sankey diagram" : "patte – Sankey-Diagramm erstellen";
    try {
      window.localStorage.setItem(LANGUAGE_KEY, language);
      LEGACY_LANGUAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      // Language selection still works without storage.
    }
  }, [language]);

  const setLanguage = useCallback((next: Language) => setLanguageState(next), []);
  const t = useCallback<Translate>((key, vars) => translate(key, language, vars), [language]);

  return <I18nContext.Provider value={{ language, setLanguage, t }}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used within I18nProvider");
  return context;
}

