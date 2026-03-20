import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function Terms() {
  const navigate = useNavigate();

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-10 space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
        </button>
        <div>
          <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">Rechtliches</p>
          <h1 className="text-2xl font-black text-foreground">AGB & Nutzungsbedingungen</h1>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">Stand: März 2026</p>

      {[
        {
          title: "1. Geltungsbereich",
          text: `Diese Allgemeinen Geschäftsbedingungen (AGB) gelten für die Nutzung der App „Melius" (nachfolgend „App") und alle damit verbundenen Dienste, die von uns bereitgestellt werden. Mit der Registrierung und Nutzung der App erklärst du dich mit diesen AGB einverstanden. Falls du mit diesen Bedingungen nicht einverstanden bist, darfst du die App nicht nutzen.`,
        },
        {
          title: "2. Leistungen",
          text: `Melius bietet eine gamifizierte Produktivitäts- und Habit-Tracking-Plattform. Zu den Hauptfunktionen gehören:\n• Tägliche KI-generierte Challenges & Quests\n• Streak- und XP-System zur Fortschrittsverfolgung\n• Charaktersammlung & Begleiter-System\n• Virtueller Shop mit Coins und Gutscheinen\n• Community-Funktionen und Freundeslisten\n\nWir behalten uns das Recht vor, den Funktionsumfang jederzeit zu erweitern, anzupassen oder einzustellen.`,
        },
        {
          title: "3. Registrierung & Konto",
          text: `Zur Nutzung der App ist eine Registrierung erforderlich. Du bist verpflichtet:\n• Wahrheitsgemäße Angaben bei der Registrierung zu machen\n• Deine Zugangsdaten geheim zu halten\n• Uns unverzüglich über einen Missbrauch deines Kontos zu informieren\n\nWir behalten uns das Recht vor, Konten bei Verstoß gegen diese AGB zu sperren oder zu löschen.`,
        },
        {
          title: "4. Virtuelle Währung & Coins",
          text: `In der App kannst du virtuelle Währung (Coins) verdienen und ausgeben. Diese Coins:\n• Haben keinen realen Geldwert und können nicht in Echtgeld umgetauscht werden\n• Können durch abgeschlossene Challenges, Streaks und andere Aktivitäten erworben werden\n• Verfallen bei Kontolöschung ersatzlos\n• Können nicht auf andere Nutzer übertragen werden\n\nWir behalten uns vor, das Coin-System, Preise und Belohnungen jederzeit anzupassen.`,
        },
        {
          title: "5. Premium-Mitgliedschaft",
          text: `Melius bietet eine optionale Premium-Mitgliedschaft gegen Entgelt. Es gelten folgende Bedingungen:\n• Die Abrechnung erfolgt im gewählten Zahlungsintervall (monatlich/jährlich)\n• Eine Kündigung ist jederzeit zum Ende der Laufzeit möglich\n• Bei Kündigung bleibt der Zugang bis Ablauf des bezahlten Zeitraums bestehen\n• Rückerstattungen werden nach billigem Ermessen gewährt und sind kein Rechtsanspruch`,
        },
        {
          title: "6. Nutzerpflichten",
          text: `Du verpflichtest dich, die App ausschließlich für legale Zwecke zu nutzen und dabei:\n• Keine falschen Identitäten zu verwenden\n• Keine anderen Nutzer zu belästigen, zu bedrohen oder zu diskriminieren\n• Keine automatisierten Skripte oder Bots einzusetzen\n• Keine Inhalte zu teilen, die gegen geltendes Recht verstoßen\n\nBei Verstößen behalten wir uns vor, den Zugang zu sperren und ggf. rechtliche Schritte einzuleiten.`,
        },
        {
          title: "7. Datenschutz",
          text: `Der Schutz deiner persönlichen Daten ist uns wichtig. Wir verarbeiten deine Daten gemäß unserer Datenschutzerklärung und den geltenden Datenschutzgesetzen (insbesondere DSGVO). Durch die Nutzung der App stimmst du der Verarbeitung deiner Daten zu den beschriebenen Zwecken zu. Du hast jederzeit das Recht auf Auskunft, Berichtigung, Löschung und Übertragbarkeit deiner Daten.`,
        },
        {
          title: "8. Haftungsbeschränkung",
          text: `Wir haften nicht für:\n• Indirekte oder mittelbare Schäden durch die App-Nutzung\n• Datenverluste durch technische Störungen\n• Schäden durch unbefugten Zugriff Dritter auf dein Konto\n• Unterbrechungen oder Ausfälle der App\n\nUnsere Haftung ist auf Vorsatz und grobe Fahrlässigkeit beschränkt. Für leichte Fahrlässigkeit haften wir nur bei Verletzung wesentlicher Vertragspflichten.`,
        },
        {
          title: "9. Änderungen der AGB",
          text: `Wir behalten uns vor, diese AGB jederzeit zu ändern. Über wesentliche Änderungen informieren wir dich per E-Mail oder über eine Benachrichtigung in der App. Die weitere Nutzung der App nach Inkrafttreten der Änderungen gilt als Zustimmung zu den neuen Bedingungen.`,
        },
        {
          title: "10. Anwendbares Recht & Streitigkeiten",
          text: `Es gilt deutsches Recht unter Ausschluss des UN-Kaufrechts. Bei Streitigkeiten aus oder im Zusammenhang mit diesen AGB sind wir bereit, an einem außergerichtlichen Schlichtungsverfahren teilzunehmen. Die EU-Kommission stellt eine Online-Streitbeilegungsplattform bereit: https://ec.europa.eu/consumers/odr`,
        },
        {
          title: "11. Kontakt",
          text: `Bei Fragen zu diesen AGB oder zur App wende dich bitte an:\n\nMelius App\nE-Mail: support@melius.app\nAntwortzeit: innerhalb von 2–5 Werktagen`,
        },
      ].map((section) => (
        <div key={section.title} className="bg-card border border-white/10 rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-bold text-foreground">{section.title}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{section.text}</p>
        </div>
      ))}
    </div>
  );
}