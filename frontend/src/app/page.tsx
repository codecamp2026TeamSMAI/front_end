import Link from "next/link";

const facilities = [
  {
    category: "ORLIK",
    name: "Orlik przy ul. Husarskiej",
    address: "ul. Husarska 12, Lublin",
    availability: "Dziś dostępne od 16:00",
    price: "od 60 zł / godz.",
    icon: "⚽",
    tone: "green",
  },
  {
    category: "SALA GIMNASTYCZNA",
    name: "Sala sportowa — SP 23",
    address: "ul. Radości 12, Lublin",
    availability: "Dziś dostępne od 17:30",
    price: "od 80 zł / godz.",
    icon: "🏀",
    tone: "orange",
  },
  {
    category: "BASEN",
    name: "Pływalnia szkolna — SP 5",
    address: "ul. Smyczkowa 3, Lublin",
    availability: "Jutro dostępne od 16:00",
    price: "od 100 zł / godz.",
    icon: "🏊",
    tone: "blue",
  },
];

export default function Home() {
  return (
    <main>
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Sport po dzwonku — strona główna">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>sport<span className="brand-light">po dzwonku</span></span>
        </Link>
        <nav className="topnav" aria-label="Nawigacja główna">
          <a className="nav-link" href="#obiekty">Obiekty</a>
          <a className="nav-link" href="#jak-to-dziala">Jak to działa</a>
          <a className="login-link" href="#logowanie">Zaloguj się <span aria-hidden="true">↗</span></a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="pulse" /> LUBLIN • RUSZAJ PO LEKCJACH</p>
          <h1>Więcej ruchu.<br /><span>Mniej wymówek.</span></h1>
          <p className="hero-description">
            Szkolne boiska, sale i baseny — teraz dostępne dla Ciebie po lekcjach.
            Wybierz miejsce i zarezerwuj swój czas.
          </p>
          <a className="primary-button" href="#obiekty">
            Znajdź obiekt <span aria-hidden="true">↓</span>
          </a>
          <div className="hero-note">
            <span className="avatar-stack" aria-hidden="true"><i>J</i><i>M</i><i>K</i></span>
            <span>Twoje miasto. Twoja gra.</span>
          </div>
        </div>
        <div className="hero-art" role="img" aria-label="Ilustracja piłki na boisku">
          <div className="art-sun" />
          <div className="art-lines" />
          <span className="art-label">GRAJ<br />PO SWOJEMU</span>
          <span className="art-ball" aria-hidden="true">⚽</span>
          <span className="art-caption">01 / AKTYWNY LUBLIN</span>
        </div>
      </section>

      <section className="facility-section" id="obiekty">
        <div className="section-heading">
          <div>
            <p className="eyebrow">PRZYKŁADOWE OBIEKTY • ZNAJDŹ SWOJE MIEJSCE</p>
            <h2>Obiekty w Twojej okolicy<span>.</span></h2>
          </div>
          <a className="text-link" href="#obiekty">Zobacz wszystkie <span aria-hidden="true">→</span></a>
        </div>
        <div className="filter-row" aria-label="Typ obiektu">
          <button className="filter-chip selected" type="button">Wszystkie <span>5</span></button>
          <button className="filter-chip" type="button">Boiska</button>
          <button className="filter-chip" type="button">Sale</button>
          <button className="filter-chip" type="button">Baseny</button>
          <span className="location-label"><span aria-hidden="true">⌖</span> Lublin</span>
        </div>
        <div className="facility-grid">
          {facilities.map((facility) => (
            <article className="facility-card" key={facility.name}>
              <div className={`facility-image ${facility.tone}`}>
                <span className="facility-icon" aria-hidden="true">{facility.icon}</span>
                <span className="category-tag">{facility.category}</span>
                <button className="save-button" type="button" aria-label={`Zapisz: ${facility.name}`}>♡</button>
              </div>
              <div className="facility-info">
                <div className="facility-title-row">
                  <h3>{facility.name}</h3>
                  <span className="rating">★ 4.8</span>
                </div>
                <p className="address"><span aria-hidden="true">⌖</span> {facility.address}</p>
                <p className="availability"><span /> {facility.availability}</p>
                <div className="card-footer">
                  <span>{facility.price}</span>
                  <a href="#logowanie" aria-label={`Sprawdź terminy: ${facility.name}`}>Terminy <span aria-hidden="true">→</span></a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="how-it-works" id="jak-to-dziala">
        <span className="how-number">01 — PROSTO I BEZPIECZNIE</span>
        <h2>Rezerwujesz. Płacisz. <span>Grasz.</span></h2>
        <p>Wybierz wolny termin, opłać rezerwację i odbierz kod dostępu na telefon.</p>
      </section>

      <footer id="logowanie">
        <span>© 2026 Sport po dzwonku</span>
        <span>Aktywny Lublin zaczyna się tutaj.</span>
      </footer>
    </main>
  );
}
