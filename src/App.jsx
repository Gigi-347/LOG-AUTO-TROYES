import React, { useEffect, useState, useRef } from "react";
import { supabase } from "./lib/supabase";
import {
  Truck, Fuel, CalendarClock, ShieldCheck,
  AlertTriangle, MapPin, LogIn, QrCode, Plus, X,
  CarFront, MapPinned, Wrench, CalendarCheck, History
} from "lucide-react";

function dateFR(date) {
  if (!date) return "—";

  const valeur = new Date(date);

  if (Number.isNaN(valeur.getTime())) return "—";

  return valeur.toLocaleDateString("fr-FR");
}

console.log("AUTO TROYES - VERSION DATEFR OK");

function Header() {
  return (
    <header className="premium-header">
      <div className="premium-brand">
       <button
  type="button"
  onClick={() => window.location.reload()}
  aria-label="Retour à l'accueil et actualisation"
  style={{
    border: "none",
    background: "transparent",
    padding: 0,
    cursor: "pointer"
  }}
>
  <img
    src={`${import.meta.env.BASE_URL}logo-auto-troyes.webp`}
    alt="AUTO TROYES"
    style={{
    width: "120px",
height: "100px",
      objectFit: "contain",
      display: "block"
    }}
  />
</button>
        <div>
          <b>AUTO <span>TROYES</span></b>
          <small>GESTION DE FLOTTE AUTOMOBILE</small>
        </div>
      </div>
      <div className="premium-status">
        <span className="status-dot"></span>
        ESPACE SÉCURISÉ
      </div>
    </header>
  );
}
function DriverForm({ token }) {
  const localDateTime = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
  };

  const [form, setForm] = useState({
    driver_name: "",
    date: localDateTime(),
    liters: "",
    mileage: "",
    station: "",
    fuel_type: "Gasoil",
    location: "",
    card: "SCHELL",
    mission: "",
    note: ""
  });

  const [receipt, setReceipt] = useState(null);
  const [ticketStatus, setTicketStatus] = useState("");
  const [showNoTicketPopup, setShowNoTicketPopup] = useState(false);
  const [vehicle, setVehicle] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [ticketNumber, setTicketNumber] = useState(null);
  const [showTicketPopup, setShowTicketPopup] = useState(false);

  useEffect(() => {
    if (!supabase || !token) return;

    supabase.functions.invoke("driver-submit", {
      body: { action: "vehicle", token }
    }).then(({ data, error }) => {
      if (error) throw error;
      setVehicle(data?.vehicle || null);
    }).catch(() => {
      setMessage("QR code invalide ou indisponible. Contactez votre responsable.");
    });
  }, [token]);

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const choosePhoto = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Merci de sélectionner une photo.");
      return;
    }

    setReceipt(file);
    setTicketStatus(type);
    setShowNoTicketPopup(false);
    setMessage("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      if (!supabase) throw new Error("Site non relié à Supabase.");
      if (!ticketStatus) {
        throw new Error("Veuillez choisir une photo ou signaler l'absence de ticket.");
      }

      let receipt_base64 = null;

      if (receipt) {
        if (receipt.size > 5 * 1024 * 1024) {
          throw new Error("La photo ne doit pas dépasser 5 Mo.");
        }

        const buffer = await receipt.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = "";

        bytes.forEach((byte) => {
          binary += String.fromCharCode(byte);
        });

        receipt_base64 = `data:${receipt.type};base64,${btoa(binary)}`;
      }
      
const { data, error } = await supabase.functions.invoke("driver-submit", {
  body: {
    action: "fuel",
    token,
    driver_name: form.driver_name,
    fuel_date: new Date(form.date).toISOString(),
    liters: form.liters,
    total_price: 0,
    mileage: form.mileage,
    station: form.station,
    fuel_type: form.fuel_type,
    location: form.location,
    card: form.card,
    mission: form.mission,
    note: [
      form.note.trim(),
      ...(form.card === "PERSO"
        ? ["⚠️ DOSSIER REMBOURSEMENT ⚠️"]
        : [])
    ].filter(Boolean).join("\n"),
    receipt_base64,
    ticket_status: ticketStatus
  }
});


    

      if (error) {
        let details = "";
        try {
          const response = await error.context.json();
          details = response?.error || "";
        } catch {}
        throw new Error(details || "Erreur lors de l'envoi du plein.");
      }

      if (data?.error) throw new Error(data.error);

      setMessage("");
      setTicketNumber(data?.ticket_number);
      setShowTicketPopup(true);

      setForm({
        driver_name: "",
        date: localDateTime(),
        liters: "",
        mileage: "",
        station: "",
        fuel_type: "Gasoil",
        location: "",
        card: "SCHELL",
        mission: "",
        note: ""
      });

      setReceipt(null);
      setTicketStatus("");
    } catch (err) {
      setMessage(err.message || "Une erreur est survenue.");
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <div className="notice warning">
        Scannez le QR code apposé dans votre véhicule.
      </div>
    );
  }

  if (!vehicle) {
    return <div className="panel">Vérification du QR code… {message}</div>;
  }

  const choiceClass = (selected, value) =>
    selected === value ? "primary" : "secondary";

  return (
    <div className="driver-wrap">

      {showTicketPopup && (
        <div style={{
          position: "fixed", inset: 0,
          background: "rgba(0,0,0,0.7)",
          display: "flex", alignItems: "center",
          justifyContent: "center", zIndex: 9999,
          padding: "20px"
        }}>
          <div style={{
            background: "white", color: "#222",
            padding: "30px", borderRadius: "16px",
            maxWidth: "420px", width: "100%",
            textAlign: "center"
          }}>
            <h2>Plein enregistré !</h2>
            <p>Votre numéro de ticket est :</p>
            <div style={{ fontSize: "48px", fontWeight: "bold", margin: "20px 0" }}>
              {String(ticketNumber).padStart(3, "0")}
            </div>
            <p>Inscrivez ce numéro sur votre ticket de carburant.</p>
            <button className="primary full" onClick={() => {
              setShowTicketPopup(false);
              setTicketNumber(null);
            }}>
              VALIDER
            </button>
          </div>
        </div>
      )}

      {showNoTicketPopup && (
        <div style={{
          position: "fixed", inset: 0,
          background: "rgba(0,0,0,0.75)",
          display: "flex", alignItems: "center",
          justifyContent: "center", zIndex: 9998,
          padding: "20px"
        }}>
          <div style={{
            background: "white", color: "#222",
            padding: "25px", borderRadius: "16px",
            maxWidth: "430px", width: "100%",
            textAlign: "center"
          }}>
            <h2>⚠️ ATTENTION</h2>
            <h3>PRENDRE UNE PHOTO DE LA POMPE</h3>
            <p>Vous devez importer une photo de la pompe ou confirmer que vous avez oublié.</p>

            <label className="primary full" style={{
              display: "block", padding: "12px",
              borderRadius: "8px", margin: "15px 0",
              cursor: "pointer"
            }}>
              IMPORTER UNE PHOTO
              <input
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: "none" }}
                onChange={e => choosePhoto(e, "pump")}
              />
            </label>

            <button className="secondary full" type="button" onClick={() => {
              setTicketStatus("forgot");
              setReceipt(null);
              setShowNoTicketPopup(false);
            }}>
              J'AI OUBLIÉ
            </button>
          </div>
        </div>
      )}

      <div className="vehicle-banner">
        <div className="vehicle-symbol"><Truck size={25} /></div>
        <div>
          <small>VÉHICULE SÉLECTIONNÉ PAR QR CODE</small>
          <h2>{vehicle.immatriculation}</h2>
          <p>{vehicle.marque || ""} {vehicle.modele || ""}</p>
        </div>
        <span className="tag green">Accès limité</span>
      </div>

      <form className="panel form" onSubmit={submit}>
        <div className="section-title">
          <Fuel />
          <div>
            <h3>Déclarer un plein complet</h3>
            <p>Les informations seront envoyées au modérateur.</p>
          </div>
        </div>

        <label>Grade / Nom
          <input name="driver_name" value={form.driver_name}
            onChange={update} required />
        </label>

        <label>Kilométrage
          <input type="number" min="0" name="mileage"
            value={form.mileage} onChange={update} required />
        </label>

        <label>Date et heure
          <input type="datetime-local" name="date"
            value={form.date} onChange={update} required />
        </label>

        <label>Litres
          <input type="number" step="0.01" min="0.01"
            name="liters" value={form.liters}
            onChange={update} required />
        </label>

        <label>Type d'essence</label>
        <div className="two">
          <button type="button" className={choiceClass(form.fuel_type, "Gasoil")}
            onClick={() => setForm({ ...form, fuel_type: "Gasoil" })}>
            GASOIL
          </button>
          <button type="button" className={choiceClass(form.fuel_type, "Essence")}
            onClick={() => setForm({ ...form, fuel_type: "Essence" })}>
            ESSENCE
          </button>
        </div>

        <label>Station</label>
        <select name="station" value={form.station} onChange={update} required>
          <option value="">Choisir une station</option>
          {["E.LECLERC", "SCHELL", "AVIA", "INTERMARCHÉ", "ESSO", "ENI", "BP"].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <label>Lieu du plein
          <input name="location" value={form.location}
            onChange={update} required />
        </label>

        <label>Carte utilisée</label>
        <div className="three">
          {["SCHELL", "EDENRED", "PERSO"].map(c => (
            <button key={c} type="button"
              className={choiceClass(form.card, c)}
              onClick={() => setForm({ ...form, card: c })}>
              {c}
            </button>
          ))}
        </div>

        <label>Code mission</label>
        <select name="mission" value={form.mission} onChange={update} required>
          <option value="">Choisir un code mission</option>
          <option value="02 - MO">02 - MO</option>
          <option value="16 - DEPP">16 - DEPP</option>
          <option value="21 - Instruction, Formation">21 - Instruction, Formation</option>
          <option value="22 - Liaison">22 - Liaison</option>
          <option value="33 - Renfort GD">33 - Renfort GD</option>
          <option value="34 - Transfèrement">34 - Transfèrement</option>
          <option value="51 - LIIC">51 - LIIC</option>
          <option value="74 - BURE">74 - BURE</option>
          <option value="00 - Autre">00 - Autre</option>
        </select>

        <label>Ticket de carburant</label>
        <label style={{ display: "block" }}>
          <span className="secondary" style={{
            display: "block", padding: "12px",
            textAlign: "center", borderRadius: "8px"
          }}>
            IMPORTER LA PHOTO DU TICKET
          </span>
          <input type="file" accept="image/*" capture="environment"
            style={{ display: "none" }}
            onChange={e => choosePhoto(e, "ticket")} />
        </label>

        <button type="button" className="secondary full"
          onClick={() => setShowNoTicketPopup(true)}>
          PAS DE TICKET
        </button>

        {ticketStatus === "ticket" && <p>Photo du ticket sélectionnée.</p>}
        {ticketStatus === "pump" && <p>Photo de la pompe sélectionnée.</p>}
        {ticketStatus === "forgot" && <p>Absence de ticket et de photo signalée.</p>}

        <label>Observation
          <textarea name="note" value={form.note}
            onChange={update} rows="3" />
        </label>

        <button className="primary full" disabled={busy}>
          {busy ? "Envoi…" : "ENVOYER LE PLEIN"}
        </button>

        {message && <div className="notice">{message}</div>}
      </form>

      <div className="panel anomaly">
        <div className="section-title">
          <AlertTriangle />
          <div>
            <h3>Signaler une anomalie</h3>
            <p>Cette fonction sera activée dans une prochaine étape.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminLogin({ onLogin }) {
  const [step, setStep] = useState("login");
  const [email, setEmail] = useState("");
  const [credential, setCredential] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const sendCode = async () => {
    setBusy(true);
    setMsg("");
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) throw new Error("Saisissez votre adresse e-mail.");
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: { shouldCreateUser: false }
      });
      if (error) throw error;
      setMsg("Un nouveau code vient de vous être envoyé par e-mail.");
    } catch (err) {
      setMsg(err.message || "Envoi impossible.");
    } finally {
      setBusy(false);
    }
  };
  const login = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (/^\d{8}$/.test(credential.trim())) {
        let result = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: credential.trim(),
          type: "invite"
        });
        if (result.error) {
          result = await supabase.auth.verifyOtp({
            email: cleanEmail,
            token: credential.trim(),
            type: "email"
          });
        }
        if (result.error) throw result.error;
        setStep("password");
        setMsg("Code validé. Choisissez votre mot de passe personnel.");
        return;
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: credential
      });
      if (error) throw error;
      await onLogin(data.session);
    } catch (err) {
      setMsg(err.message || "Connexion impossible.");
    } finally {
      setBusy(false);
    }
  };
  const savePassword = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      if (password.length < 8) {
        throw new Error("Le mot de passe doit contenir au moins 8 caractères.");
      }
      if (password !== confirmPassword) {
        throw new Error("Les deux mots de passe ne correspondent pas.");
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!data.session) throw new Error("Veuillez vous reconnecter.");
      await onLogin(data.session);
    } catch (err) {
      setMsg(err.message || "Impossible d'enregistrer le mot de passe.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="panel login">
      <div className="section-title">
        <LogIn />
        <div>
          <h3>Connexion modérateur</h3>
          <p>Accès réservé aux personnes autorisées.</p>
        </div>
      </div>
      {step === "login" && (
        <form onSubmit={login}>
          <label>Adresse e-mail
            <input type="email" value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="nom@entreprise.fr" required />
          </label>
          <label>Mot de passe ou code temporaire à 8 chiffres
            <input type="password" value={credential}
              onChange={e => setCredential(e.target.value)} required />
          </label>
          <button className="primary full"
            disabled={busy || !email || !credential}>
            {busy ? "Vérification…" : "Connexion"}
          </button>
        </form>
      )}
      {step === "password" && (
        <form onSubmit={savePassword}>
          <label>Choisir votre mot de passe
            <input type="password" value={password}
              onChange={e => setPassword(e.target.value)}
              minLength="8" required />
          </label>
          <label>Confirmer le mot de passe
            <input type="password" value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              minLength="8" required />
          </label>
          <button className="primary full"
            disabled={busy || !password || !confirmPassword}>
            {busy ? "Enregistrement…" : "Enregistrer mon mot de passe"}
          </button>
        </form>
      )}
      {step === "login" && (
        <button type="button" className="secondary full"
          onClick={sendCode} disabled={busy || !email}>
          Recevoir un nouveau code par e-mail
        </button>
      )}
      {msg && <div className="notice">{msg}</div>}
    </div>
  );
}
function Dashboard({ session, onLogout }) {
  const [stats, setStats] = useState({
    vehicles: 0, pending: 0, anomalies: 0, events: 0
  });
  const [fuels, setFuels] = useState([]);
  const [pendingFuels, setPendingFuels] = useState([]);
  const [selectedFuel, setSelectedFuel] = useState(null);
  const [fuelFilter, setFuelFilter] = useState("all");
  const [fuelCategory, setFuelCategory] = useState("pending");
const [fuelFiltersOpen, setFuelFiltersOpen] = useState(false);
const [fuelDateFrom, setFuelDateFrom] = useState("");
const [fuelDateTo, setFuelDateTo] = useState("");
const [fuelVehicleFilter, setFuelVehicleFilter] = useState("");
const [fuelMissionFilter, setFuelMissionFilter] = useState("");
const [fuelLocationFilter, setFuelLocationFilter] = useState("");
const [fuelSort, setFuelSort] = useState("recent");
  const [showFuelReview, setShowFuelReview] = useState(false);
 const [vehicles, setVehicles] = useState([]);
const [selectedVehicle, setSelectedVehicle] = useState(null);
  useEffect(() => {
  if (!selectedVehicle) {
    setRepairHistory([]);
    return;
  }

  const chargerHistorique = async () => {
    setRepairHistoryBusy(true);

    const { data, error } = await supabase
      .from("reparations_vehicules")
      .select("*")
      .eq("vehicle_id", selectedVehicle.id)
      .order("date_depot", { ascending: false });

    if (error) {
      console.error(error);
      setRepairHistory([]);
    } else {
      setRepairHistory(data || []);
    }

    setRepairHistoryBusy(false);
  };

  chargerHistorique();
}, [selectedVehicle?.id]);

const [detachements, setDetachements] = useState([]);
  const [detachementEnModification, setDetachementEnModification] = useState(null);
  const [nouveauDetachement, setNouveauDetachement] = useState({
  nom: "",
  ville: "",
  type_territoire: ""
});
const [detachementBusy, setDetachementBusy] = useState(false);
const [ateliersAuto, setAteliersAuto] = useState([]);
  const [nouvelAtelier, setNouvelAtelier] = useState({
  nom: "",
  ville: "",
  type_territoire: ""
});

const [atelierEnModification, setAtelierEnModification] = useState(null);

const [atelierBusy, setAtelierBusy] = useState(false);
  const [vehicleTab, setVehicleTab] = useState("Informations");
  const [err, setErr] = useState("");
  const [role, setRole] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteMsg, setInviteMsg] = useState("");
  const [qrBusy, setQrBusy] = useState(false);
  const [qrLink, setQrLink] = useState("");
  const [qrMsg, setQrMsg] = useState("");
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [vehicleGalleryCategory, setVehicleGalleryCategory] = useState("Tous");
  const vehicleGallery = [
  { categorie: "Blindés", marque: "Soframe", modele: "Centaure VIPG", photo: "vehicles/centaure.webp" },
  { categorie: "Blindés", marque: "Berliet", modele: "VBRG", photo: "vehicles/vbrg.webp" },
  { categorie: "Blindés", marque: "Renault", modele: "VAB", photo: "vehicles/vab.webp" },

  { categorie: "Mobilité", marque: "Renault", modele: "B110", photo: "vehicles/b110.webp" },
  { categorie: "Mobilité", marque: "Renault", modele: "VME", photo: "vehicles/vme.webp" },
  { categorie: "Mobilité", marque: "Renault", modele: "VMG", photo: "vehicles/vmg.webp" },

  { categorie: "Transport et logistique", marque: "Iveco", modele: "Irisbus Gendarmerie", photo: "vehicles/irisbus.webp" },
  { categorie: "Transport et logistique", marque: "Renault", modele: "TRM 2000", photo: "vehicles/trm2000.webp" },
  { categorie: "Transport et logistique", marque: "Renault", modele: "Premium 320.19 dCi", photo: "vehicles/premium.webp" },
  { categorie: "Transport et logistique", marque: "Renault", modele: "TRM 2000 DRAP", photo: "vehicles/drap.webp" },

  { categorie: "Outre-mer", marque: "Toyota", modele: "Land Cruiser", photo: "vehicles/land-cruiser.webp" },
  { categorie: "Outre-mer", marque: "Toyota", modele: "Hilux", photo: "vehicles/hilux.webp" },
  { categorie: "Outre-mer", marque: "Dacia", modele: "Duster", photo: "vehicles/duster.webp" },
  { categorie: "Outre-mer", marque: "Renault", modele: "Master", photo: "vehicles/master.webp" },
  { categorie: "Outre-mer", marque: "Quad", modele: "Quad Gendarmerie", photo: "vehicles/quad.webp" },

  { categorie: "Anciens modèles", marque: "Jeep", modele: "P40", photo: "vehicles/p40.webp" }
];
  const [vehicleBusy, setVehicleBusy] = useState(false);
  const [vehicleMsg, setVehicleMsg] = useState("");
  const [newVehicle, setNewVehicle] = useState({
    immatriculation: "",
   marque: "",
modele: "",
photo_url: "",
    ville: "",
type_territoire: "",
detachement_id: "",
localisation_detaillee: "",
atelier_auto_id: "",
kilometrage: "",
    categorie: "",
    etat_service: "En service",
    stationnement_habituel: "",
    date_visite_periodique: "",
    date_controle_technique: ""
  });
  const [newVehiclePhoto, setNewVehiclePhoto] = useState(null);
const [photoPreview, setPhotoPreview] = useState("");
const [photoAnalysisBusy, setPhotoAnalysisBusy] = useState(false);
  const [activeSection, setActiveSection] = useState("Tableau de bord");
  const [menuOpen, setMenuOpen] = useState(false);
const [menuCategory, setMenuCategory] = useState("");
  const menuRef = useRef(null);
  useEffect(() => {
  const fermerMenuExterieur = (event) => {
    if (menuRef.current && !menuRef.current.contains(event.target)) {
      setMenuOpen(false);
      setMenuCategory("");
    }
  };

  const fermerAvecEchap = (event) => {
    if (event.key === "Escape") {
      setMenuOpen(false);
      setMenuCategory("");
    }
  };

  document.addEventListener("mousedown", fermerMenuExterieur);
  document.addEventListener("touchstart", fermerMenuExterieur);
  document.addEventListener("keydown", fermerAvecEchap);

  return () => {
    document.removeEventListener("mousedown", fermerMenuExterieur);
    document.removeEventListener("touchstart", fermerMenuExterieur);
    document.removeEventListener("keydown", fermerAvecEchap);
  };
}, []);
  const [rdMonth, setRdMonth] = useState(
  new Date().toISOString().slice(0, 7)
);
    // Gestion de la navigation avec les flèches du navigateur
  const navigationReady = useRef(false);
  const restoringHistory = useRef(false);

  useEffect(() => {
    const initialView = {
      activeSection: "Tableau de bord",
      fuelCategory: "pending",
      selectedFuel: null,
      selectedVehicle: null,
      showFuelReview: false,
      vehicleTab: "Informations"
    };

    // Crée un point de départ dans l'historique
    window.history.replaceState(
      {
        ...(window.history.state || {}),
        autoTroyesView: initialView
      },
      "",
      window.location.href
    );

    window.history.pushState(
      {
        ...(window.history.state || {}),
        autoTroyesView: initialView
      },
      "",
      window.location.href
    );

    navigationReady.current = true;

    const handleBack = (event) => {
      const view = event.state?.autoTroyesView;

      if (!view) return;

      restoringHistory.current = true;

      setActiveSection(view.activeSection);
      setFuelCategory(view.fuelCategory);
      setSelectedFuel(view.selectedFuel);
      setSelectedVehicle(view.selectedVehicle);
      setShowFuelReview(view.showFuelReview);
      setVehicleTab(view.vehicleTab);
    };

    window.addEventListener("popstate", handleBack);

    return () => {
      window.removeEventListener("popstate", handleBack);
    };
  }, []);

  useEffect(() => {
    if (!navigationReady.current) return;

    // Ne pas recréer une entrée quand on restaure une ancienne page
    if (restoringHistory.current) {
      restoringHistory.current = false;
      return;
    }

    const currentView = {
      activeSection,
      fuelCategory,
      selectedFuel,
      selectedVehicle,
      showFuelReview,
      vehicleTab
    };

    window.history.pushState(
      {
        ...(window.history.state || {}),
        autoTroyesView: currentView
      },
      "",
      window.location.href
    );
  }, [
    activeSection,
    fuelCategory,
    selectedFuel,
    selectedVehicle,
    showFuelReview,
    vehicleTab
  ]);
 
const generateMonthlyRD = async () => {
  const [year, month] = rdMonth.split("-").map(Number);

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);

  const { data, error } = await supabase
    .from("fuel_entries")
   .select(`
  fuel_date,
  driver_name,
  mission_code,
  liters,
  mileage,
  ticket_number,
  ticket_status,
  fuel_type,
  fuel_card,
  fuel_location,
  vehicles(
    immatriculation,
    marque,
    modele,
    categorie
  )
`)
    .eq("status", "approved")
    .gte("fuel_date", start.toISOString())
    .lt("fuel_date", end.toISOString());

  if (error) {
    setErr("Impossible de récupérer le RD : " + error.message);
    return;
  }

  const rows = (data || []).sort((a, b) => {
    const plaqueA = a.vehicles?.immatriculation || "";
    const plaqueB = b.vehicles?.immatriculation || "";

    return plaqueA.localeCompare(plaqueB) ||
      new Date(a.fuel_date) - new Date(b.fuel_date);
  });

  if (rows.length === 0) {
    setErr("Aucun plein validé pour ce mois.");
    return;
  }

  const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  const lines = rows.map(f => {
    const v = f.vehicles || {};

    const vehicule = [
      v.marque,
      v.modele,
      v.categorie ? `(${v.categorie})` : ""
    ].filter(Boolean).join(" ");

    const ticket = f.ticket_number != null
      ? String(f.ticket_number).padStart(3, "0")
      : (f.ticket_status === "forgot" ? "Sans ticket" : "—");

    return `
      <tr>
        <td>${escapeHTML(ticket)}</td>
        <td>${escapeHTML(new Date(f.fuel_date).toLocaleDateString("fr-FR"))}</td>
        <td>
          <strong>${escapeHTML(v.immatriculation || "—")}</strong><br>
          ${escapeHTML(vehicule || "—")}
        </td>
       <td>${escapeHTML(f.driver_name || "—")}</td>
<td>${escapeHTML(f.mission_code || "—")}</td>
        <td>${escapeHTML(f.mileage)} km</td>
        <td>${escapeHTML(f.liters)} L</td>
        <td>${escapeHTML(f.fuel_type || "—")}</td>
        <td>${escapeHTML(f.fuel_location || "—")}</td>
        <td>${escapeHTML(f.fuel_card || "—")}</td>
      </tr>
    `;
  }).join("");

  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    setErr("Autorisez les fenêtres pop-up pour créer le PDF.");
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>RD mensuel AUTO TROYES ${rdMonth}</title>
      <style>
        @page {
          size: A4 portrait;
          margin: 8mm;
        }

        * {
          box-sizing: border-box;
        }

        body {
          font-family: Arial, sans-serif;
          color: #111;
          margin: 0;
          font-size: 8px;
        }

        h1 {
          text-align: center;
          font-size: 17px;
          margin: 0 0 5px;
        }

        .subtitle {
          text-align: center;
          font-size: 10px;
          margin-bottom: 14px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }

        th, td {
          border: 1px solid #555;
          padding: 5px 3px;
          text-align: center;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }

        th {
          background: #e8edf3;
          font-size: 7.5px;
          font-weight: bold;
        }

        td {
          font-size: 7.5px;
          line-height: 1.3;
        }

        tbody tr:nth-child(even) {
          background: #f3f5f7;
        }

        thead {
          display: table-header-group;
        }

        tr {
          break-inside: avoid;
        }

        .footer {
          margin-top: 10px;
          text-align: right;
          font-size: 7px;
          color: #555;
        }
      </style>
    </head>
    <body>
      <h1>AUTO TROYES</h1>
      <div class="subtitle">
        RELEVÉ DE DISTRIBUTION MENSUEL — ${escapeHTML(rdMonth)}
      </div>

      <table>
       <colgroup>
  <col style="width: 8%">
  <col style="width: 10%">
  <col style="width: 15%">
  <col style="width: 12%">
  <col style="width: 10%">
  <col style="width: 10%">
  <col style="width: 6%">
  <col style="width: 9%">
  <col style="width: 10%">
  <col style="width: 10%">
</colgroup>
        <thead>
          <tr>
            <th>N° ticket</th>
            <th>Date du plein</th>
            <th>Plaque et véhicule (type)</th>
            <th>Nom du militaire</th>
<th>Code mission</th>
<th>Kilométrage</th>
            <th>Litres</th>
            <th>Carburant</th>
            <th>Lieu</th>
            <th>Carte essence</th>
          </tr>
        </thead>
        <tbody>
          ${lines}
        </tbody>
      </table>

      <div class="footer">
        AUTO TROYES · Gestion de flotte automobile
      </div>
    </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
};

  const loadData = async () => {
    if (!supabase) return;
    const [v, p, a, f, pf] = await Promise.all([
      supabase.from("vehicles")
        .select("*", { count: "exact", head: true }),
      supabase.from("fuel_entries")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase.from("anomalies")
        .select("*", { count: "exact", head: true })
        .eq("status", "open"),
      supabase.from("fuel_entries")
      .select("id,created_at,fuel_date,driver_name,liters,mileage,station,note,status,receipt_path,ticket_number,ticket_month,fuel_type,fuel_card,fuel_location,mission_code,ticket_status,vehicles(immatriculation)")
        .order("created_at", { ascending: false }),
supabase.from("fuel_entries")
  .select("id,created_at,fuel_date,driver_name,liters,mileage,station,note,status,receipt_path,fuel_type,fuel_card,fuel_location,mission_code,ticket_status,vehicles(immatriculation)")
  .eq("status", "pending")
  .order("fuel_date", { ascending: false })
    ]);
    if (v.error || p.error || a.error || f.error) {
      setErr("Impossible de charger les données. Vérifiez les autorisations et le schéma SQL.");
      return;
    }
    setStats({
      vehicles: v.count || 0,
      pending: p.count || 0,
      anomalies: a.count || 0,
      events: 0
    });
    const fuelsWithReceipts = await Promise.all(
  (f.data || []).map(async (fuel) => {
    if (!fuel.receipt_path) return { ...fuel, receipt_url: null };

    const { data } = await supabase.storage
      .from("fuel-receipts")
      .createSignedUrl(fuel.receipt_path, 3600);

    return {
      ...fuel,
      receipt_url: data?.signedUrl || null
    };
  })
);

setFuels(fuelsWithReceipts);
    const pendingWithReceipts = await Promise.all(
  (pf.data || []).map(async (fuel) => {
    if (!fuel.receipt_path) {
      return { ...fuel, receipt_url: null };
    }

    const { data } = await supabase.storage
      .from("fuel-receipts")
      .createSignedUrl(fuel.receipt_path, 3600);

    return {
      ...fuel,
      receipt_url: data?.signedUrl || null
    };
  })
);

setPendingFuels(pendingWithReceipts);
   const vv = await supabase.from("vehicles")
  .select(`
    *,
    id,
    immatriculation,
    marque,
    modele,
    photo_url,
    kilometrage,
    categorie,
    etat_service,
    ville,
    type_territoire,
    detachement_id,
    localisation_detaillee,
    atelier_auto_id,
    date_visite_periodique,
    date_controle_technique
  `)
  .order("immatriculation");
 if (vv.error) {
  setErr("Impossible de charger les véhicules : " + vv.error.message);
  return;
}

const vehiclesWithPhotos = await Promise.all(
  (vv.data || []).map(async (vehicle) => {
    if (!vehicle.photo_url) {
      return { ...vehicle, photo_signed_url: null };
    }

    const { data, error } = await supabase.storage
      .from("vehicle-photos")
      .createSignedUrl(vehicle.photo_url, 3600);

    return {
      ...vehicle,
      photo_signed_url: error ? null : data?.signedUrl || null
    };
  })
);

setVehicles(vehiclesWithPhotos);

const { data: detachmentsData, error: detachmentsError } =
  await supabase
    .from("detachements")
    .select("*")
    .order("nom");

if (detachmentsError) {
  setErr("Erreur de chargement des détachements : " + detachmentsError.message);
  return;
}

const { data: workshopsData, error: workshopsError } =
  await supabase
    .from("ateliers_auto")
    .select("*")
    .order("nom");

if (workshopsError) {
  setErr("Erreur de chargement des ateliers : " + workshopsError.message);
  return;
}

setDetachements(detachmentsData || []);
setAteliersAuto(workshopsData || []);
    const { data: repairData, error: repairError } = await supabase
  .from("reparations_vehicules")
  .select("*")
  .eq("statut", "en_cours");

if (repairError) throw repairError;

setActiveRepair(repairData || []);
setErr("");
  };
const ajouterDetachement = async (e) => {
  e.preventDefault();
  setDetachementBusy(true);

  try {
    const nom = nouveauDetachement.nom.trim();
    const ville = nouveauDetachement.ville.trim();

    if (!nom || !ville) {
      throw new Error("Le nom et la ville sont obligatoires.");
    }

    const { error } = await supabase
      .from("detachements")
      .insert({
        nom,
        ville,
        type_territoire: nouveauDetachement.type_territoire || null
      });

    if (error) throw error;

    await loadData();

    setNouveauDetachement({
      nom: "",
      ville: "",
      type_territoire: ""
    });

    alert("Détachement créé avec succès.");
  } catch (error) {
    alert("Erreur : " + error.message);
  } finally {
    setDetachementBusy(false);
  }
};
  const modifierDetachement = async (e) => {
  e.preventDefault();

  if (!detachementEnModification) return;

  try {
    const { error } = await supabase
      .from("detachements")
      .update({
        nom: detachementEnModification.nom.trim(),
        ville: detachementEnModification.ville.trim(),
        type_territoire: detachementEnModification.type_territoire || null
      })
      .eq("id", detachementEnModification.id);

    if (error) throw error;

    await loadData();
    setDetachementEnModification(null);
    alert("Détachement modifié avec succès.");
  } catch (error) {
    alert("Erreur : " + error.message);
  }
};
  const changerStatutDetachement = async (d) => {
  const nouveauStatut = !d.actif;

  const { error } = await supabase
    .from("detachements")
    .update({ actif: nouveauStatut })
    .eq("id", d.id);

  if (error) {
    alert("Erreur : " + error.message);
    return;
  }

  await loadData();
};
  const ajouterAtelier = async (e) => {
  e.preventDefault();
  setAtelierBusy(true);

  try {
    const nom = nouvelAtelier.nom.trim();
    const ville = nouvelAtelier.ville.trim();

    if (!nom || !ville) {
      throw new Error("Le nom et la ville sont obligatoires.");
    }

    const { error } = await supabase
      .from("ateliers_auto")
      .insert({
        nom,
        ville,
        type_territoire: nouvelAtelier.type_territoire || null
      });

    if (error) throw error;

    await loadData();

    setNouvelAtelier({
      nom: "",
      ville: "",
      type_territoire: ""
    });

    alert("Atelier auto créé avec succès.");
  } catch (error) {
    alert("Erreur : " + error.message);
  } finally {
    setAtelierBusy(false);
  }
};
  const modifierAtelier = async (e) => {
  e.preventDefault();

  if (!atelierEnModification) return;

  try {
    const { error } = await supabase
      .from("ateliers_auto")
      .update({
        nom: atelierEnModification.nom.trim(),
        ville: atelierEnModification.ville.trim(),
        type_territoire: atelierEnModification.type_territoire || null
      })
      .eq("id", atelierEnModification.id);

    if (error) throw error;

    await loadData();
    setAtelierEnModification(null);
    alert("Atelier auto modifié avec succès.");
  } catch (error) {
    alert("Erreur : " + error.message);
  }
};
  const changerStatutAtelier = async (atelier) => {
  const nouveauStatut = !atelier.actif;

  const { error } = await supabase
    .from("ateliers_auto")
    .update({ actif: nouveauStatut })
    .eq("id", atelier.id);

  if (error) {
    alert("Erreur : " + error.message);
    return;
  }

  await loadData();
  alert(nouveauStatut ? "Atelier réactivé." : "Atelier désactivé.");
};
  useEffect(() => {
    if (!supabase || !session?.user?.id) return;
    supabase.from("moderators")
      .select("role")
      .eq("user_id", session.user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error) setRole(data?.role || "");
      });
  }, [session?.user?.id]);
  useEffect(() => {
    loadData();
  }, []);
  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel("dashboard-actualisation")
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "vehicles"
      }, loadData)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "fuel_entries"
      }, loadData)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  const [editVehicle, setEditVehicle] = useState({
  ville: "",
  type_territoire: "",
  detachement_id: "",
  localisation_detaillee: "",
  atelier_auto_id: "",
  kilometrage: "",
  date_visite_periodique: "",
  date_controle_technique: ""
});
const [showEditVehicle, setShowEditVehicle] = useState(false);
  const [showRepairForm, setShowRepairForm] = useState(false);
const [repairReason, setRepairReason] = useState("");
const [repairBusy, setRepairBusy] = useState(false);
const [activeRepair, setActiveRepair] = useState(null);
  const [repairHistory, setRepairHistory] = useState([]);
const [repairHistoryBusy, setRepairHistoryBusy] = useState(false);
const [editVehicleBusy, setEditVehicleBusy] = useState(false);
  const updateNewVehicle = (e) => {
    setNewVehicle({
      ...newVehicle,
      [e.target.name]: e.target.value
    });
  };
  const enregistrerModificationVehicule = async (e) => {
  e.preventDefault();

  if (!selectedVehicle) return;

  setEditVehicleBusy(true);

  try {
    const { error } = await supabase
      .from("vehicles")
      .update({
        ville: editVehicle.ville.trim() || null,
        type_territoire: editVehicle.type_territoire || null,
        detachement_id: editVehicle.detachement_id || null,
        localisation_detaillee: editVehicle.localisation_detaillee.trim() || null,
        atelier_auto_id: editVehicle.atelier_auto_id || null,
        kilometrage: Number(editVehicle.kilometrage),
        date_visite_periodique: editVehicle.date_visite_periodique || null,
        date_controle_technique: editVehicle.date_controle_technique || null
      })
      .eq("id", selectedVehicle.id);

    if (error) throw error;

    await loadData();

    const { data, error: vehicleError } = await supabase
      .from("vehicles")
      .select("*")
      .eq("id", selectedVehicle.id)
      .single();

    if (vehicleError) throw vehicleError;

    setSelectedVehicle(data);
    setShowEditVehicle(false);
    alert("Les détails du véhicule ont été modifiés.");
  } catch (error) {
    alert("Erreur : " + error.message);
  } finally {
    setEditVehicleBusy(false);
  }
};
  const addVehicle = async (e) => {
    e.preventDefault();
    setVehicleBusy(true);
    setVehicleMsg("");
    try {
      if (!supabase) throw new Error("Connexion à Supabase indisponible.");
      const registration = newVehicle.immatriculation.trim().toUpperCase();
      if (!registration) throw new Error("L'immatriculation est obligatoire.");
      const mileage = Number(newVehicle.kilometrage);
      if (!Number.isSafeInteger(mileage) || mileage < 0) {
        throw new Error("Le kilométrage doit être un nombre entier positif.");
      }
      let photoUrl = newVehicle.photo_url || null;

if (newVehiclePhoto) {
  const extension = newVehiclePhoto.name.split(".").pop().toLowerCase();
  const fileName = `${crypto.randomUUID()}.${extension}`;
  const filePath = `vehicules/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from("vehicle-photos")
    .upload(filePath, newVehiclePhoto, {
      upsert: false
    });

  if (uploadError) throw uploadError;

  photoUrl = filePath;
}
      const payload = {
        immatriculation: registration,
        marque: newVehicle.marque.trim(),
        modele: newVehicle.modele.trim(),
      photo_url: photoUrl,
        kilometrage: mileage,
                categorie: newVehicle.categorie.trim() || null,
        ville: newVehicle.ville.trim() || null,
type_territoire: newVehicle.type_territoire || null,
detachement_id: newVehicle.detachement_id || null,
localisation_detaillee: newVehicle.localisation_detaillee.trim() || null,
atelier_auto_id: newVehicle.atelier_auto_id || null,
       etat_service: "En service",
        date_visite_periodique: newVehicle.date_visite_periodique || null,
        date_controle_technique: newVehicle.date_controle_technique || null
      };
      const { data, error } = await supabase
        .from("vehicles")
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      await loadData();
      setSelectedVehicle(data);
      setVehicleTab("Informations");
      setShowAddVehicle(false);
      setNewVehicle({
        immatriculation: "",
        marque: "",
        modele: "",
        ville: "",
type_territoire: "",
detachement_id: "",
localisation_detaillee: "",
atelier_auto_id: "",
        photo_url: "",
        kilometrage: "",
        categorie: "",
        etat_service: "En service",
        date_visite_periodique: "",
        date_controle_technique: ""
      });
      setNewVehiclePhoto(null);
      setPhotoPreview("");
      setVehicleMsg("Véhicule enregistré.");
    } catch (error) {
      setVehicleMsg(error.message || "Impossible d'ajouter le véhicule.");
    } finally {
      setVehicleBusy(false);
    }
  };
const generateQr = async () => {
  if (!selectedVehicle || role !== "admin") return;

  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    setQrMsg("Autorise les fenêtres pop-up pour générer la fiche QR.");
    return;
  }

  setQrBusy(true);
  setQrMsg("");

  const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  try {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    const accessToken = sessionData.session?.access_token;

    if (!accessToken) {
      throw new Error("Session administrateur introuvable. Reconnectez-vous.");
    }

    const { data, error } = await supabase.functions.invoke(
      "generate-vehicle-qr",
      {
        body: { vehicle_id: selectedVehicle.id },
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );

    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    if (!data?.qr_url) throw new Error("Le lien QR code n'a pas été reçu.");

    const vehicleName = [
      selectedVehicle.marque,
      selectedVehicle.modele
    ].filter(Boolean).join(" ");

    const registration = selectedVehicle.immatriculation || "";

    const qrImage =
      "https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=" +
      encodeURIComponent(data.qr_url);

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <title>QR Code - AUTO TROYES</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            text-align: center;
            color: #111;
            padding: 45px 20px;
          }
          h1 { font-size: 30px; margin-bottom: 8px; }
          h2 { font-size: 23px; margin-top: 35px; }
          .registration {
            font-size: 20px;
            font-weight: bold;
            margin: 15px;
          }
          img { width: 330px; height: 330px; margin: 25px auto; }
          p { font-size: 15px; line-height: 1.6; }
          .footer {
            margin-top: 45px;
            border-top: 1px solid #ccc;
            padding-top: 15px;
            font-size: 12px;
          }
          @media print {
            body { padding: 20px; }
          }
        </style>
      </head>
      <body>
        <h1>AUTO TROYES</h1>
        <p>FICHE D'IDENTIFICATION DU VÉHICULE</p>
        <h2>${escapeHtml(vehicleName || "Véhicule")}</h2>
        <div class="registration">${escapeHtml(registration)}</div>
        <img id="qr-image" src="${escapeHtml(qrImage)}" alt="QR Code du véhicule">
        <p>Scannez ce QR code pour déclarer un plein de carburant<br>
        ou signaler une anomalie sur ce véhicule.</p>
        <div class="footer">AUTO TROYES · Gestion sécurisée du parc automobile</div>
        <script>
          const img = document.getElementById("qr-image");
          img.onload = () => {
            window.focus();
            window.print();
          };
          img.onerror = () => {
            document.body.insertAdjacentHTML(
              "beforeend",
              "<p>Impossible de charger le QR code. Réessayez.</p>"
            );
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
    setQrMsg("Fiche QR générée. Choisis « Enregistrer au format PDF » dans l'impression.");
  } catch (error) {
    printWindow.close();
    setQrMsg(error.message || "Impossible de générer le QR code.");
  } finally {
    setQrBusy(false);
  }
};
  const copyQrLink = async () => {
    try {
      await navigator.clipboard.writeText(qrLink);
      setQrMsg("Lien QR code copié.");
    } catch {
      setQrMsg("Copie impossible. Sélectionnez et copiez le lien manuellement.");
    }
  };
  const inviteModerator = async (e) => {
    e.preventDefault();
    setInviteBusy(true);
    setInviteMsg("");
    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        throw new Error("Session administrateur introuvable. Reconnectez-vous.");
      }
      const { data, error } = await supabase.functions.invoke(
        "invite-moderator",
        {
          body: { email: inviteEmail },
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setInviteMsg("Invitation envoyée avec succès.");
      setInviteEmail("");
    } catch (error) {
      setInviteMsg(error.message || "Erreur lors de l'invitation.");
    } finally {
      setInviteBusy(false);
    }
  };

const validate = async (id, status) => {
  setErr("");

  const { data, error } = await supabase
    .from("fuel_entries")
    .update({
      status,
      reviewed_by: session.user.id,
      reviewed_at: new Date().toISOString()
    })
    .eq("id", id)
    .select();

  if (error) {
    setErr("Validation impossible : " + error.message);
    return;
  }

  if (!data || data.length === 0) {
    setErr("Aucun plein modifié. Vérifiez les autorisations Supabase.");
    return;
  }

  setSelectedFuel(null);
  await loadData();

  setErr(status === "approved"
    ? "Plein validé avec succès."
    : "Plein refusé avec succès."
  );
};

    const approvedFuels = fuels.filter(f => f.status === "approved");
const totalFuels = approvedFuels.length;
const totalLiters = approvedFuels.reduce(
  (total, fuel) => total + Number(fuel.liters || 0),
  0
);

const pendingCount = fuels.filter(
  fuel => fuel.status === "pending"
).length;

const approvedCount = fuels.filter(
  fuel => fuel.status === "approved"
).length;

const rejectedCount = fuels.filter(
  fuel => fuel.status === "rejected"
).length;

const filteredFuels = fuels
  .filter(f => f.status === fuelCategory)
  .filter(f => {
    const date = (f.fuel_date || f.created_at || "").slice(0, 10);

    if (fuelDateFrom && date < fuelDateFrom) return false;
    if (fuelDateTo && date > fuelDateTo) return false;

    const vehicle = f.vehicles?.immatriculation || "";
    if (fuelVehicleFilter && vehicle !== fuelVehicleFilter) return false;

    const mission = f.mission_code || "";
    if (
      fuelMissionFilter &&
      !mission.toLowerCase().includes(fuelMissionFilter.toLowerCase())
    ) return false;

    const location = f.fuel_location || "";
    if (
      fuelLocationFilter &&
      !location.toLowerCase().includes(fuelLocationFilter.toLowerCase())
    ) return false;

    return true;
  })
  .sort((a, b) => {
    const dateA = new Date(a.fuel_date || a.created_at || 0).getTime();
    const dateB = new Date(b.fuel_date || b.created_at || 0).getTime();

    if (fuelSort === "recent") return dateB - dateA;
    if (fuelSort === "oldest") return dateA - dateB;

    const plateA = a.vehicles?.immatriculation || "";
    const plateB = b.vehicles?.immatriculation || "";

    return fuelSort === "za"
      ? plateB.localeCompare(plateA, "fr")
      : plateA.localeCompare(plateB, "fr");
  });

if (selectedFuel) {
  const fuel = selectedFuel;

  return (
    <div className="admin">
      <button className="secondary" onClick={() => setSelectedFuel(null)}>
        ← Retour à la liste des pleins
      </button>

      <section className="panel" style={{
        background: "#151D29",
        color: "#FFFFFF",
        marginTop: "20px",
        padding: "25px",
        border: "1px solid #34465C"
      }}>
        <h1 style={{ color: "#FFFFFF" }}>DÉTAIL DU PLEIN</h1>
        <p style={{ color: "#55B8FF" }}>
          {fuel.vehicles?.immatriculation || "Véhicule non renseigné"}
        </p>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "18px",
          marginTop: "25px"
        }}>
          {[
            ["Chauffeur", fuel.driver_name],
            ["Date", dateFR(fuel.fuel_date || fuel.created_at)],
            ["Litres", `${fuel.liters ?? "—"} L`],
            ["Kilométrage", `${fuel.mileage ?? "—"} km`],
            ["Station", fuel.station],
            ["Carburant", fuel.fuel_type],
            ["Carte utilisée", fuel.fuel_card],
            ["Lieu du plein", fuel.fuel_location],
            ["Code mission", fuel.mission_code],
            ["Ticket", fuel.ticket_status === "forgot"
              ? "Absence de ticket et de photo"
              : fuel.ticket_status]
          ].map(([label, value]) => (
            <div key={label} style={{
              background: "#202C3B",
              borderRadius: "10px",
              padding: "15px"
            }}>
              <small style={{ color: "#91A6BD" }}>{label}</small>
              <p style={{
                color: "#FFFFFF",
                fontWeight: "600",
                margin: "7px 0 0"
              }}>{value || "Non renseigné"}</p>
            </div>
          ))}
        </div>

        <div style={{
          background: "#202C3B",
          padding: "15px",
          borderRadius: "10px",
          marginTop: "18px"
        }}>
          <b>Observation</b>
          <p>{fuel.note || "Aucune observation."}</p>
        </div>

        {fuel.receipt_url && (
          <p style={{ marginTop: "20px" }}>
            <a href={fuel.receipt_url} target="_blank" rel="noreferrer">
              Consulter le justificatif
            </a>
          </p>
        )}
{err && (
  <div className="notice" style={{ width: "100%" }}>
    {err}
  </div>
)}
        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          marginTop: "25px"
        }}>
          {fuel.status === "pending" && (
            <>
              <button className="primary"
                onClick={() => validate(fuel.id, "approved")}>
                VALIDER LE PLEIN
              </button>
              <button className="secondary"
                onClick={() => validate(fuel.id, "rejected")}>
                REFUSER LE PLEIN
              </button>
            </>
          )}

          {fuel.status !== "pending" && (
            <button className="primary" onClick={async () => {
              const { error } = await supabase
                .from("fuel_entries")
                .update({
                  status: "pending",
                  reviewed_by: null,
                  reviewed_at: null
                })
                .eq("id", fuel.id);

              if (error) {
                setErr("Impossible de remettre le plein en attente : " + error.message);
                return;
              }

              setSelectedFuel(null);
              await loadData();
            }}>
              ANNULER {fuel.status === "approved" ? "LA VALIDATION" : "LE REFUS"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

  if (selectedVehicle) {
    const v = selectedVehicle;
    const repair = Array.isArray(activeRepair)
  ? activeRepair.find(r => r.vehicle_id === v.id)
  : null;
    return (
      <div className="admin">
       
        <button className="secondary"
          onClick={() => {
            setSelectedVehicle(null);
            setQrLink("");
            setQrMsg("");
          }}>
          ← Retour au parc automobile
        </button>
     <div className="vehicle-hero">
  {v.photo_url && (
    <img
      src={v.photo_url}
      alt={`${v.marque} ${v.modele}`}
      className="vehicle-photo"
    />
  )}

  <div>
    <span className="vehicle-eyebrow">FICHE VÉHICULE</span>
    <h1>{v.marque} {v.modele}</h1>
    <p className="vehicle-registration">
      {v.immatriculation} · {v.categorie || "Véhicule"}
    </p>
  </div>

  <span className={`vehicle-status ${
    v.etat_service === "En réparation" ? "repair" :
    v.etat_service === "Hors service" ? "out" : "active"
  }`}>
    {v.etat_service || "En service"}
  </span>
</div>
        {role === "admin" && (
          <section className="panel">
            <div className="section-title">
              <QrCode />
              <div>
                <h3>QR code du véhicule</h3>
                <p>Créer un accès chauffeur limité à ce véhicule.</p>
              </div>
            </div>
            <button className="primary"
              onClick={generateQr} disabled={qrBusy}>
              {qrBusy ? "Création en cours…" : "Générer le QR code"}
            </button>
            {qrMsg && <div className="notice">{qrMsg}</div>}
            {qrLink && (
              <div style={{ marginTop: "12px" }}>
                <label>Lien privé du QR code
                  <input readOnly value={qrLink} />
                </label>
                <button className="secondary" onClick={copyQrLink}>
                  Copier le lien
                </button>
                <p className="muted">
                  Ce lien donne accès aux déclarations de ce véhicule.
                  Ne le partagez pas publiquement.
                </p>
              </div>
            )}
          </section>
        )}
       <div className="vehicle-tabs">
          {["Informations", "Historique des réparations", "Anomalies", "Cartes essence", "Documents"].map(tab => (
            <button key={tab}
              className={vehicleTab === tab ? "primary" : "secondary"}
              onClick={() => setVehicleTab(tab)}>
              {tab}
            </button>
          ))}
        </div>
     <section className="vehicle-actions">
       <button
  type="button"
  className="at-button"
  onClick={() => {
    setEditVehicle({
      ville: v.ville || "",
      type_territoire: v.type_territoire || "",
      detachement_id: v.detachement_id || "",
      localisation_detaillee: v.localisation_detaillee || "",
      atelier_auto_id: v.atelier_auto_id || "",
      kilometrage: v.kilometrage ?? "",
      date_visite_periodique: v.date_visite_periodique || "",
      date_controle_technique: v.date_controle_technique || ""
    });
    setShowEditVehicle(true);
  }}
>
  MODIFIER LES DÉTAILS DU VÉHICULE
</button>
    {v.etat_service === "En réparation" && (
  <button
    type="button"
    className="at-button"
    onClick={async () => {
      if (!window.confirm("Confirmer le retour du véhicule au détachement ?")) return;
      try {
        const { error } = await supabase.rpc(
          "retour_vehicule_reparation",
          {
            p_vehicle_id: v.id,
            p_detachement_id: null
          }
        );
        if (error) throw error;
        await loadData();
        const { data, error: vehicleError } = await supabase
          .from("vehicles")
          .select("*")
          .eq("id", v.id)
          .single();
        if (vehicleError) throw vehicleError;
        setSelectedVehicle(data);
        setActiveRepair(null);
        alert("Le véhicule est de retour dans son détachement.");
      } catch (error) {
        alert("Erreur : " + error.message);
      }
    }}
  >
    RETOUR AU DÉTACHEMENT
  </button>
)}

{v.etat_service !== "En réparation" && (
  <button
    type="button"
    className="at-button"
    onClick={() => {
      setRepairReason("");
      setShowRepairForm(true);
    }}
  >
    DÉPÔT À L'ATELIER AUTO
  </button>
)}
</section>

<section className="vehicle-content">
  
<h2>{vehicleTab}</h2>
         {v.etat_service === "En réparation" && repair && (
  <div className="panel">
    <h3>INFORMATIONS DE RÉPARATION</h3>

    <p>
      En réparation depuis :{" "}
      {new Date(repair.date_depot).toLocaleDateString("fr-FR")}
    </p>

    <p>Atelier : {repair.atelier_auto_nom}</p>

    <p>Motif : {repair.motif}</p>
  </div>
)}
{showEditVehicle && (
  <form
    className="panel"
    onSubmit={enregistrerModificationVehicule}
  >
    <h2>MODIFIER LES DÉTAILS DU VÉHICULE</h2>

    <h3>AFFECTATION GÉOGRAPHIQUE</h3>

    <label>Ville</label>
    <input
      value={editVehicle.ville}
      onChange={(e) => setEditVehicle({
        ...editVehicle, ville: e.target.value
      })}
    />

    <label>Territoire</label>
    <select
      value={editVehicle.type_territoire}
      onChange={(e) => setEditVehicle({
        ...editVehicle, type_territoire: e.target.value
      })}
    >
      <option value="">Métropole</option>
      <option value="DOM">DOM</option>
      <option value="TOM">TOM</option>
    </select>

    <label>Détachement</label>
    <select
      value={editVehicle.detachement_id}
      onChange={(e) => setEditVehicle({
        ...editVehicle, detachement_id: e.target.value
      })}
    >
      <option value="">Aucun détachement</option>
      {detachements.filter(d => d.actif).map(d => (
        <option key={d.id} value={d.id}>{d.nom}</option>
      ))}
    </select>

    <label>Localisation actuelle</label>
    <input
      value={editVehicle.localisation_detaillee}
      onChange={(e) => setEditVehicle({
        ...editVehicle, localisation_detaillee: e.target.value
      })}
    />

    <h3>ATELIER AUTO</h3>

    <label>Atelier rattaché</label>
    <select
      value={editVehicle.atelier_auto_id}
      onChange={(e) => setEditVehicle({
        ...editVehicle, atelier_auto_id: e.target.value
      })}
    >
      <option value="">Aucun atelier</option>
      {ateliersAuto.filter(a => a.actif).map(a => (
        <option key={a.id} value={a.id}>{a.nom}</option>
      ))}
    </select>

    <h3>KILOMÉTRAGE ET ÉCHÉANCES</h3>

    <label>Kilométrage</label>
    <input
      type="number"
      min="0"
      required
      value={editVehicle.kilometrage}
      onChange={(e) => setEditVehicle({
        ...editVehicle, kilometrage: e.target.value
      })}
    />

    <label>Visite périodique</label>
    <input
      type="date"
      value={editVehicle.date_visite_periodique}
      onChange={(e) => setEditVehicle({
        ...editVehicle, date_visite_periodique: e.target.value
      })}
    />

    <label>Contrôle technique</label>
    <input
      type="date"
      value={editVehicle.date_controle_technique}
      onChange={(e) => setEditVehicle({
        ...editVehicle, date_controle_technique: e.target.value
      })}
    />

    <button type="submit" className="at-button" disabled={editVehicleBusy}>
      {editVehicleBusy ? "ENREGISTREMENT..." : "ENREGISTRER"}
    </button>

    <button
      type="button"
      className="at-button"
      onClick={() => setShowEditVehicle(false)}
    >
      ANNULER
    </button>
  </form>
)}
         {showRepairForm && (
  <form
    className="panel"
    onSubmit={async (e) => {
      e.preventDefault();
      if (repairBusy) return;

      setRepairBusy(true);

      try {
        const { error } = await supabase.rpc(
          "deposer_vehicule_reparation",
          {
            p_vehicle_id: v.id,
            p_motif: repairReason
          }
        );

        if (error) throw error;

        const { data: updatedVehicle, error: vehicleError } =
          await supabase
            .from("vehicles")
            .select("*")
            .eq("id", v.id)
            .single();

        if (vehicleError) throw vehicleError;

        setSelectedVehicle(updatedVehicle);
        setShowRepairForm(false);
        setRepairReason("");
        alert("Véhicule déposé à l'atelier auto.");
      } catch (error) {
        alert("Erreur : " + error.message);
      } finally {
        setRepairBusy(false);
      }
    }}
  >
    <h2>DÉPÔT À L'ATELIER AUTO</h2>

    <p>
      Atelier : {ateliersAuto.find(a => a.id === v.atelier_auto_id)?.nom || "Aucun atelier"}
    </p>

    <label>Motif de la réparation</label>

    <textarea
      required
      value={repairReason}
      onChange={(e) => setRepairReason(e.target.value)}
      placeholder="Décris le problème ou les travaux à effectuer..."
      rows={4}
    />

    <button type="submit" className="at-button" disabled={repairBusy}>
      {repairBusy ? "ENREGISTREMENT..." : "VALIDER LE DÉPÔT"}
    </button>

    <button
      type="button"
      className="at-button"
      onClick={() => setShowRepairForm(false)}
    >
      ANNULER
    </button>
  </form>
)}
        {vehicleTab === "Historique des réparations" && (
  <div className="panel">
    <h2>HISTORIQUE DES RÉPARATIONS</h2>

    {repairHistoryBusy ? (
      <p>Chargement de l'historique...</p>
    ) : repairHistory.length === 0 ? (
      <p>Aucune réparation enregistrée pour ce véhicule.</p>
    ) : (
      repairHistory.map((r) => (
        <div key={r.id} className="panel">
          <h3>{r.atelier_auto_nom}</h3>
          <p><strong>Motif :</strong> {r.motif}</p>
          <p>
            <strong>Date de dépôt :</strong>{" "}
            {new Date(r.date_depot).toLocaleDateString("fr-FR")}
          </p>
          <p>
            <strong>Date de retour :</strong>{" "}
            {r.date_retour
              ? new Date(r.date_retour).toLocaleDateString("fr-FR")
              : "Véhicule toujours en réparation"}
          </p>
          <p>
            <strong>Statut :</strong>{" "}
            {r.statut === "terminee" ? "Terminée" : "En cours"}
          </p>
        </div>
      ))
    )}
  </div>
)}
  {vehicleTab === "Informations" && (
  <div className="vehicle-info-grid">

    <section className="vehicle-info-card">
      <h3><CarFront size={22} /> IDENTIFICATION</h3>
      <p><b>Marque :</b> {v.marque || "Non renseignée"}</p>
      <p><b>Modèle :</b> {v.modele || "Non renseigné"}</p>
      <p><b>Immatriculation :</b> {v.immatriculation}</p>
      <p><b>Catégorie :</b> {v.categorie || "Non renseignée"}</p>
      <p><b>Kilométrage :</b> {v.kilometrage ?? "Non renseigné"} km</p>
    </section>

    <section className="vehicle-info-card">
      <h3><MapPinned size={22} /> AFFECTATION</h3>
      <p><b>Ville :</b> {v.ville || "Non renseignée"}</p>
      <p><b>Territoire :</b> {v.type_territoire || "Métropole"}</p>
      <p><b>Détachement :</b> {
        detachements.find(d => d.id === v.detachement_id)?.nom || "Non affecté"
      }</p>
      <p><b>Localisation :</b> {
        v.localisation_detaillee || "Non renseignée"
      }</p>
    </section>

    <section className="vehicle-info-card">
     <h3><Wrench size={22} /> ATELIER AUTO</h3>
      <p><b>Atelier rattaché :</b> {
        ateliersAuto.find(a => a.id === v.atelier_auto_id)?.nom || "Aucun atelier"
      }</p>
      <p><b>État de service :</b> {v.etat_service || "En service"}</p>
    </section>

    <section className="vehicle-info-card">
      <h3><CalendarCheck size={22} /> ÉCHÉANCES</h3>
      <p><b>Visite périodique :</b> {dateFR(v.date_visite_periodique)}</p>
      <p><b>Contrôle technique :</b> {dateFR(v.date_controle_technique)}</p>
    </section>

   
  </div>
)}

 {!["Informations", "Historique des réparations"].includes(vehicleTab) && (
    <p className="empty">
      Cette rubrique sera activée dans une prochaine étape.
    </p>
  )}
</section>

        {role === "admin" && (
          <section className="panel" style={{ marginTop: "20px" }}>
            <h3 style={{ color: "#ff5b5b" }}>Suppression du véhicule</h3>
            <p>
              Cette action supprimera également les pleins,
              les anomalies et les données associées.
            </p>

            <button
              type="button"
              onClick={async () => {
                const confirmation = window.confirm(
                  `Confirmer la suppression définitive du véhicule ${v.immatriculation} et de toutes ses données associées ?`
                );

                if (!confirmation) return;

         const { data, error } = await supabase.functions.invoke(
  "delete-vehicle",
  {
    body: { vehicle_id: v.id }
  }
);

if (error) {
  let details = error.message;

  try {
    const response = await error.context.json();
    details = response?.error || details;
  } catch {}

  alert("ERREUR SUPPRESSION : " + details);
  return;
}

if (data?.error) {
  alert("ERREUR SUPPRESSION : " + data.error);
  return;
}

                setSelectedVehicle(null);
                setQrLink("");
                setQrMsg("");
                await loadData();
                setErr("Véhicule supprimé avec ses données associées.");
              }}
              style={{
                background: "#a92828",
                color: "#fff",
                border: "none",
                padding: "13px 20px",
                borderRadius: "8px",
                fontWeight: "bold",
                cursor: "pointer"
              }}
            >
              SUPPRIMER CE VÉHICULE
            </button>
          </section>
        )}
      </div>

    );
  }

  if (showFuelReview) {
  return (
    <div className="admin">
      <section className="panel">
        <button onClick={() => setShowFuelReview(false)}>
          ← Retour au tableau de bord
        </button>

        <h2>Pleins à vérifier ({pendingFuels.length})</h2>

        {pendingFuels.length === 0 ? (
          <p>Aucun plein en attente.</p>
        ) : (
          pendingFuels.map((fuel) => (
            <button
              key={fuel.id}
              className="panel"
              style={{ display: "block", width: "100%", marginBottom: "12px", textAlign: "left" }}
  onClick={() => setSelectedFuel(fuel)}
            >
              <strong>{fuel.vehicles?.immatriculation || "Véhicule"}</strong>
              <p>{fuel.liters} litres · {fuel.mileage} km</p>
              <p>{fuel.driver_name} · {dateFR(fuel.fuel_date || fuel.created_at)}</p>
            </button>
          ))
        )}
            </section>

      {selectedFuel && (
        <div style={{
          position: "fixed",
          inset: 0,
          zIndex: 10000,
          background: "rgba(0,0,0,0.7)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "15px"
        }}>
          <div className="panel" style={{
            background: "white",
            width: "100%",
            maxWidth: "600px",
            maxHeight: "90vh",
            overflowY: "auto",
            padding: "20px"
          }}>
            <h2>Détails du plein à vérifier</h2>
            <p><b>Véhicule :</b> {selectedFuel.vehicles?.immatriculation || "Non renseigné"}</p>
            <p><b>Chauffeur :</b> {selectedFuel.driver_name}</p>
            <p><b>Date :</b> {dateFR(selectedFuel.fuel_date || selectedFuel.created_at)}</p>
            <p><b>Litres :</b> {selectedFuel.liters}</p>
            <p><b>Kilométrage :</b> {selectedFuel.mileage} km</p>
            <p><b>Station :</b> {selectedFuel.station}</p>
<p><b>Type de carburant :</b> {selectedFuel.fuel_type || "Non renseigné"}</p>
<p><b>Carte :</b> {selectedFuel.fuel_card || "Non renseigné"}</p>
<p><b>Lieu du plein :</b> {selectedFuel.fuel_location || "Non renseigné"}</p>
<p><b>Code mission :</b> {selectedFuel.mission_code || "Non renseigné"}</p>
<p><b>Observation :</b> {selectedFuel.note || "Aucune"}</p>
<p><b>Ticket :</b> {selectedFuel.ticket_status === "forgot" ? "Absence de ticket et de photo de la pompe." : selectedFuel.ticket_status || "Non renseigné"}</p>

            {selectedFuel.receipt_url && (
              <p>
                <a href={selectedFuel.receipt_url} target="_blank" rel="noreferrer">
                  Voir le justificatif
                </a>
              </p>
            )}

            <div className="actions">
              <button className="mini approve"
                onClick={async () => {
                  await validate(selectedFuel.id, "approved");
                  setSelectedFuel(null);
                }}>
                Valider
              </button>

              <button className="mini reject"
                onClick={async () => {
                  await validate(selectedFuel.id, "rejected");
                  setSelectedFuel(null);
                }}>
                Refuser
              </button>

              <button className="secondary"
                onClick={() => setSelectedFuel(null)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
  return (
    <div className="admin">
      <div className="dash-head">
        <div>

<div className="at-menu" ref={menuRef}>
  <button
    type="button"
    className="at-menu-toggle"
    onClick={() => {
      setMenuOpen(true);
      setMenuCategory("");
    }}
  >
    <span>☰</span>
    <span>MENU</span>
  </button>

  {menuOpen && (
    <div
      className="at-menu-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          setMenuOpen(false);
          setMenuCategory("");
        }
      }}
    >
      <div className="at-menu-panel">
        <div className="at-menu-header">
         <div className="at-menu-logo">
  <img
    src={`${import.meta.env.BASE_URL}logo-auto-troyes.webp`}
    alt="AUTO TROYES"
    style={{
      width: "180px",
      height: "110px",
      objectFit: "contain"
    }}
  />
</div>

          <button
            type="button"
            className="at-menu-close"
            onClick={() => {
              setMenuOpen(false);
              setMenuCategory("");
            }}
          >
            ✕
          </button>
        </div>

        <div className="at-menu-content">
          <button
            className="at-menu-category"
            onClick={() => setMenuCategory(menuCategory === "ESSENCE" ? "" : "ESSENCE")}
          >
            ESSENCE <span>{menuCategory === "ESSENCE" ? "−" : "+"}</span>
          </button>

          {menuCategory === "ESSENCE" && (
            <div className="at-menu-sub">
              <button onClick={() => { setActiveSection("ESSENCE"); setMenuOpen(false); }}>AJOUTER UN PLEIN</button>
              <button onClick={() => { setActiveSection("ESSENCE"); setMenuOpen(false); }}>CONTRÔLER LES PLEINS</button>
             <button onClick={() => {
  setActiveSection("RD");
  setMenuOpen(false);
  setMenuCategory("");
}}>
  IMPRIMER MON RD MENSUEL
</button>
            </div>
          )}

          <button
            className="at-menu-category"
            onClick={() => setMenuCategory(menuCategory === "VÉHICULE" ? "" : "VÉHICULE")}
          >
            VÉHICULE <span>{menuCategory === "VÉHICULE" ? "−" : "+"}</span>
          </button>

          {menuCategory === "VÉHICULE" && (
            <div className="at-menu-sub">
              <button onClick={() => { setActiveSection("VÉHICULE"); setMenuOpen(false); }}>VOIR MA FLOTTE</button>
              <button onClick={() => { setActiveSection("Tableau de bord"); setShowAddVehicle(true); setMenuOpen(false); }}>AJOUTER / SUPPRIMER UN VÉHICULE</button>
              <button onClick={() => { setActiveSection("VÉHICULE"); setMenuOpen(false); }}>VOIR / MODIFIER LA LOCALISATION D’UN VÉHICULE</button>
              <button onClick={() => { setActiveSection("VÉHICULE"); setMenuOpen(false); }}>CRÉER UNE FICHE ANOMALIE</button>
            </div>
          )}
                    <button
            className="at-menu-category"
            onClick={() => setMenuCategory(
              menuCategory === "ORGANISATION" ? "" : "ORGANISATION"
            )}
          >
            ORGANISATION
            <span>{menuCategory === "ORGANISATION" ? "−" : "+"}</span>
          </button>

         {menuCategory === "ORGANISATION" && (
  <div className="at-menu-sub">
    <button onClick={() => {
      setActiveSection("DÉTACHEMENTS");
      setMenuOpen(false);
      setMenuCategory("");
    }}>
      GÉRER LES DÉTACHEMENTS
    </button>

    <button onClick={() => {
      setActiveSection("ATELIERS");
      setMenuOpen(false);
      setMenuCategory("");
    }}>
      GÉRER LES ATELIERS AUTO
    </button>
  </div>
)}
        </div>

        <div className="at-menu-footer">
          AUTO TROYES · GESTION DE FLOTTE
        </div>
      </div>
    </div>
  )}
</div>


{activeSection === "ESSENCE" && (
  <section className="panel">
    <h2>ESSENCE</h2>
    <p>Registre des déclarations de carburant.</p>

    <div style={{
      display: "flex",
      gap: "10px",
      alignItems: "stretch",
      margin: "25px 0",
      width: "100%"
    }}>
      {[
        ["pending", "EN ATTENTE", pendingCount],
        ["approved", "VALIDÉS", approvedCount],
        ["rejected", "REFUSÉS", rejectedCount]
      ].map(([status, label, count]) => (
        <button
          key={status}
          onClick={() => setFuelCategory(status)}
          style={{
            flex: 1,
            minHeight: "85px",
            padding: "15px 8px",
            borderRadius: "12px",
            border: fuelCategory === status
              ? "2px solid #38A8FF"
              : "1px solid #34465C",
            background: fuelCategory === status ? "#14558A" : "#202C3B",
            color: "#FFFFFF",
            fontSize: "clamp(12px, 1.5vw, 17px)",
            fontWeight: "800",
            cursor: "pointer"
          }}
        >
          {label}
          <div style={{ fontSize: "22px", marginTop: "7px" }}>{count}</div>
        </button>
      ))}

      <button
        onClick={() => setFuelFiltersOpen(!fuelFiltersOpen)}
        style={{
          minWidth: "110px",
          padding: "12px",
          borderRadius: "12px",
          border: "1px solid #398DCA",
          background: "#111B28",
          color: "#55B8FF",
          fontWeight: "800",
          cursor: "pointer"
        }}
      >
        ☷ FILTRES
      </button>
    </div>

    {fuelFiltersOpen && (
      <div style={{
        background: "#202C3B",
        border: "1px solid #34465C",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "22px",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
        gap: "15px"
      }}>
        <label style={{ color: "#FFFFFF" }}>
          Date de début
          <input type="date" value={fuelDateFrom}
            onChange={e => setFuelDateFrom(e.target.value)} />
        </label>

        <label style={{ color: "#FFFFFF" }}>
          Date de fin
          <input type="date" value={fuelDateTo}
            onChange={e => setFuelDateTo(e.target.value)} />
        </label>

        <label style={{ color: "#FFFFFF" }}>
          Véhicule
          <select value={fuelVehicleFilter}
            onChange={e => setFuelVehicleFilter(e.target.value)}>
            <option value="">Tous les véhicules</option>
            {[...new Set(fuels.map(f =>
              f.vehicles?.immatriculation
            ).filter(Boolean))].sort().map(plate => (
              <option key={plate} value={plate}>{plate}</option>
            ))}
          </select>
        </label>

        <label style={{ color: "#FFFFFF" }}>
          Code mission
          <input value={fuelMissionFilter}
            onChange={e => setFuelMissionFilter(e.target.value)}
            placeholder="Rechercher un code" />
        </label>

        <label style={{ color: "#FFFFFF" }}>
          Localisation
          <input value={fuelLocationFilter}
            onChange={e => setFuelLocationFilter(e.target.value)}
            placeholder="Rechercher un lieu" />
        </label>

        <label style={{ color: "#FFFFFF" }}>
          Classement
          <select value={fuelSort}
            onChange={e => setFuelSort(e.target.value)}>
            <option value="recent">Plus récents</option>
            <option value="oldest">Plus anciens</option>
            <option value="az">Véhicule A à Z</option>
            <option value="za">Véhicule Z à A</option>
          </select>
        </label>

        <button className="secondary" onClick={() => {
          setFuelDateFrom("");
          setFuelDateTo("");
          setFuelVehicleFilter("");
          setFuelMissionFilter("");
          setFuelLocationFilter("");
          setFuelSort("recent");
        }}>
          RÉINITIALISER LES FILTRES
        </button>
      </div>
    )}

   

    <h3 style={{ color: "#FFFFFF" }}>
      {fuelCategory === "pending" ? "Pleins en attente" :
       fuelCategory === "approved" ? "Pleins validés" :
       "Pleins refusés"}
      {" "}({filteredFuels.length})
    </h3>

    {filteredFuels.length === 0 ? (
      <p className="empty">Aucun plein correspondant à ces critères.</p>
    ) : filteredFuels.map(f => (
      <button
        key={f.id}
        onClick={() => setSelectedFuel(f)}
        style={{
          display: "block",
          width: "100%",
          textAlign: "left",
          marginBottom: "12px",
          padding: "18px",
          borderRadius: "12px",
          border: "1px solid #34465C",
          background: "#151D29",
          color: "#FFFFFF",
          cursor: "pointer"
        }}
      >
        <strong style={{ color: "#55B8FF", fontSize: "17px" }}>
          {f.vehicles?.immatriculation || "Véhicule non renseigné"}
        </strong>
        <p>{f.liters} litres · {f.mileage} km</p>
        <p>{f.driver_name} · {dateFR(f.fuel_date || f.created_at)}</p>
        <p>{f.mission_code || "Mission non renseignée"} · {f.fuel_location || "Lieu non renseigné"}</p>
        <span style={{ color: "#55B8FF", fontWeight: "bold" }}>
          CONSULTER LE DÉTAIL →
        </span>
      </button>
    ))}
  </section>
)}
{selectedFuel && (
  <div style={{
    position: "fixed",
    inset: 0,
    zIndex: 10000,
    background: "rgba(0,0,0,0.7)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "15px"
  }}>
    <div className="panel" style={{
      background: "white",
      width: "100%",
      maxWidth: "600px",
      maxHeight: "90vh",
      overflowY: "auto",
      padding: "20px"
    }}>
      <h2>Détails du plein à vérifier</h2>
      <p><b>Véhicule :</b> {selectedFuel.vehicles?.immatriculation || "Non renseigné"}</p>
      <p><b>Chauffeur :</b> {selectedFuel.driver_name}</p>
      <p><b>Date :</b> {dateFR(selectedFuel.fuel_date || selectedFuel.created_at)}</p>
      <p><b>Litres :</b> {selectedFuel.liters}</p>
      <p><b>Kilométrage :</b> {selectedFuel.mileage} km</p>
      <p><b>Station :</b> {selectedFuel.station}</p>
      <p><b>Type de carburant :</b> {selectedFuel.fuel_type || "Non renseigné"}</p>
<p><b>Carte :</b> {selectedFuel.fuel_card || "Non renseigné"}</p>
<p><b>Lieu du plein :</b> {selectedFuel.fuel_location || "Non renseigné"}</p>
<p><b>Code mission :</b> {selectedFuel.mission_code || "Non renseigné"}</p>
<p><b>Observation :</b> {
  selectedFuel.note
    ? selectedFuel.note
    : "Aucune observation."
}</p>
<p><b>Ticket :</b> {selectedFuel.ticket_status === "forgot" ? "Absence de ticket et de photo de la pompe." : selectedFuel.ticket_status || "Non renseigné"}</p>
{selectedFuel.status === "rejected" &&
  ["admin", "moderator"].includes(role) && (
    <button
      className="primary"
      onClick={async () => {
        const { error } = await supabase
          .from("fuel_entries")
          .update({ status: "pending" })
          .eq("id", selectedFuel.id);

        if (error) {
          alert("Erreur : " + error.message);
          return;
        }

        alert("Le refus a été annulé. Le plein est de nouveau en attente.");
        setSelectedFuel(null);
        await loadData();
      }}
    >
      ANNULER LE REFUS
    </button>
)}
      <button className="secondary"
        onClick={() => setSelectedFuel(null)}>
        Fermer
      </button>
    </div>
  </div>
)}
       {activeSection === "DÉTACHEMENTS" && (
  <section className="panel">
    <h2>GESTION DES DÉTACHEMENTS</h2>
    <p>Liste des détachements enregistrés.</p>
<form onSubmit={ajouterDetachement} className="panel">
  <h3>AJOUTER UN DÉTACHEMENT</h3>

  <input
    type="text"
    placeholder="Nom du détachement"
    value={nouveauDetachement.nom}
    onChange={(e) => setNouveauDetachement({
      ...nouveauDetachement,
      nom: e.target.value
    })}
    required
  />

  <input
    type="text"
    placeholder="Ville"
    value={nouveauDetachement.ville}
    onChange={(e) => setNouveauDetachement({
      ...nouveauDetachement,
      ville: e.target.value
    })}
    required
  />

<div style={{
  display: "flex",
  alignItems: "center",
  gap: "18px",
  margin: "12px 0",
  flexWrap: "wrap"
}}>
  <span style={{ fontSize: "13px", color: "#aaa" }}>
    Cochez pour choisir :
  </span>

  <label style={{
    display: "flex",
    alignItems: "center",
    gap: "6px",
    fontSize: "14px",
    cursor: "pointer"
  }}>
    <input
      type="checkbox"
      style={{ width: "16px", height: "16px", margin: 0 }}
      checked={nouveauDetachement.type_territoire === "DOM"}
      onChange={(e) => setNouveauDetachement({
        ...nouveauDetachement,
        type_territoire: e.target.checked ? "DOM" : ""
      })}
    />
    DOM
  </label>

  <label style={{
    display: "flex",
    alignItems: "center",
    gap: "6px",
    fontSize: "14px",
    cursor: "pointer"
  }}>
    <input
      type="checkbox"
      style={{ width: "16px", height: "16px", margin: 0 }}
      checked={nouveauDetachement.type_territoire === "TOM"}
      onChange={(e) => setNouveauDetachement({
        ...nouveauDetachement,
        type_territoire: e.target.checked ? "TOM" : ""
      })}
    />
    TOM
  </label>
</div>

  <button type="submit" disabled={detachementBusy}>
    {detachementBusy ? "ENREGISTREMENT..." : "CRÉER LE DÉTACHEMENT"}
  </button>
</form>
    {detachements.length === 0 ? (
      <p>Aucun détachement enregistré pour le moment.</p>
    ) : (
      <div className="two">
       {detachements.map((d) => (
  <div className="panel" key={d.id}>
    {detachementEnModification?.id === d.id ? (
      <form onSubmit={modifierDetachement}>
        <h3>MODIFIER LE DÉTACHEMENT</h3>

        <input
          type="text"
          value={detachementEnModification.nom}
          onChange={(e) => setDetachementEnModification({
            ...detachementEnModification,
            nom: e.target.value
          })}
          required
        />

        <input
          type="text"
          value={detachementEnModification.ville}
          onChange={(e) => setDetachementEnModification({
            ...detachementEnModification,
            ville: e.target.value
          })}
          required
        />

        <select
          value={detachementEnModification.type_territoire}
          onChange={(e) => setDetachementEnModification({
            ...detachementEnModification,
            type_territoire: e.target.value
          })}
        >
          <option value="">Métropole</option>
          <option value="DOM">DOM</option>
          <option value="TOM">TOM</option>
        </select>

        <button type="submit">ENREGISTRER</button>
        <button
          type="button"
          onClick={() => setDetachementEnModification(null)}
        >
          ANNULER
        </button>
      </form>
    ) : (
      <>
        <h3>{d.nom}</h3>
        <p>Ville : {d.ville}</p>
        <p>Territoire : {d.type_territoire || "Métropole"}</p>
        <p>Statut : {d.actif ? "Actif" : "Désactivé"}</p>
<button
  type="button"
  className="at-button"
  onClick={() => changerStatutDetachement(d)}
>
  {d.actif ? "DÉSACTIVER" : "RÉACTIVER"}
</button>
       <button
  type="button"
  className="at-button"
  onClick={() => setDetachementEnModification({
    id: d.id,
    nom: d.nom,
    ville: d.ville,
    type_territoire: d.type_territoire || ""
  })}
>
  MODIFIER
</button>
      </>
    )}
  </div>
))}
      </div>
    )}
  </section>
)}

{activeSection === "ATELIERS" && (
  <section className="panel">
    <h2>GESTION DES ATELIERS AUTO</h2>
    <p>Liste des ateliers automobiles enregistrés.</p>
<form onSubmit={ajouterAtelier} className="panel">
  <h3>AJOUTER UN ATELIER AUTO</h3>

  <input
    type="text"
    placeholder="Nom de l'atelier auto"
    value={nouvelAtelier.nom}
    onChange={(e) => setNouvelAtelier({
      ...nouvelAtelier,
      nom: e.target.value
    })}
    required
  />

  <input
    type="text"
    placeholder="Ville"
    value={nouvelAtelier.ville}
    onChange={(e) => setNouvelAtelier({
      ...nouvelAtelier,
      ville: e.target.value
    })}
    required
  />

  <div style={{
    display: "flex",
    alignItems: "center",
    gap: "18px",
    margin: "12px 0",
    flexWrap: "wrap"
  }}>
    <span style={{ fontSize: "13px", color: "#aaa" }}>
      Cochez pour choisir :
    </span>

    <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
      <input
        type="checkbox"
        style={{ width: "16px", height: "16px", margin: 0 }}
        checked={nouvelAtelier.type_territoire === "DOM"}
        onChange={(e) => setNouvelAtelier({
          ...nouvelAtelier,
          type_territoire: e.target.checked ? "DOM" : ""
        })}
      />
      DOM
    </label>

    <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
      <input
        type="checkbox"
        style={{ width: "16px", height: "16px", margin: 0 }}
        checked={nouvelAtelier.type_territoire === "TOM"}
        onChange={(e) => setNouvelAtelier({
          ...nouvelAtelier,
          type_territoire: e.target.checked ? "TOM" : ""
        })}
      />
      TOM
    </label>
  </div>

  <button type="submit" className="at-button" disabled={atelierBusy}>
    {atelierBusy ? "ENREGISTREMENT..." : "CRÉER L'ATELIER AUTO"}
  </button>
</form>
  {ateliersAuto.length === 0 ? (
  <p>Aucun atelier automobile enregistré pour le moment.</p>
) : (
  <div className="two">
    {ateliersAuto.map((a) => (
      <div className="panel" key={a.id}>
        {atelierEnModification?.id === a.id ? (
          <form onSubmit={modifierAtelier}>
            <h3>MODIFIER L'ATELIER AUTO</h3>

            <input
              type="text"
              value={atelierEnModification.nom}
              onChange={(e) => setAtelierEnModification({
                ...atelierEnModification,
                nom: e.target.value
              })}
              required
            />

            <input
              type="text"
              value={atelierEnModification.ville}
              onChange={(e) => setAtelierEnModification({
                ...atelierEnModification,
                ville: e.target.value
              })}
              required
            />

            <select
              value={atelierEnModification.type_territoire}
              onChange={(e) => setAtelierEnModification({
                ...atelierEnModification,
                type_territoire: e.target.value
              })}
            >
              <option value="">Métropole</option>
              <option value="DOM">DOM</option>
              <option value="TOM">TOM</option>
            </select>

            <button type="submit" className="at-button">
              ENREGISTRER
            </button>

            <button
              type="button"
              className="at-button"
              onClick={() => setAtelierEnModification(null)}
            >
              ANNULER
            </button>
          </form>
        ) : (
          <>
            <h3>{a.nom}</h3>
            <p>Ville : {a.ville}</p>
            <p>Territoire : {a.type_territoire || "Métropole"}</p>
            <p>Statut : {a.actif ? "Actif" : "Désactivé"}</p>

            <button
              type="button"
              className="at-button"
              onClick={() => setAtelierEnModification({
                id: a.id,
                nom: a.nom,
                ville: a.ville,
                type_territoire: a.type_territoire || ""
              })}
            >
              MODIFIER
            
            </button>
                        <button
              type="button"
              className="at-button"
              onClick={() => changerStatutAtelier(a)}
            >
              {a.actif ? "DÉSACTIVER" : "RÉACTIVER"}
            </button>
          </>
             )}
      </div>
    ))}
  </div>
)}
  </section>
)}
{activeSection === "RD" && (
  <section className="panel">
    <h2>RELEVÉ DE DISTRIBUTION MENSUEL</h2>

    <p>
      Sélectionnez un mois pour générer le PDF des pleins validés.
    </p>

    <div style={{
      display: "flex",
      gap: "12px",
      alignItems: "center",
      flexWrap: "wrap",
      margin: "20px 0"
    }}>
      <label style={{ color: "#FFFFFF" }}>
        Mois du RD :
        <input
          type="month"
          value={rdMonth}
          onChange={e => setRdMonth(e.target.value)}
        />
      </label>

      <button className="primary" onClick={generateMonthlyRD}>
        PDF du RD mensuel
      </button>
    </div>
  </section>
)}
{activeSection === "VÉHICULE" && (
  <section className="panel">
    <h2>VÉHICULE</h2>
   {vehicles.length === 0 ? (
  <p className="empty">Aucun véhicule enregistré.</p>
) : vehicles.map(v => (
  <div className="vehicle-row" key={v.id}
    onClick={() => {
      setSelectedVehicle(v);
      setVehicleTab("Informations");
      setQrLink("");
      setQrMsg("");
    }}
    style={{ cursor: "pointer" }}>
    <div className="vehicle-symbol small">
      <Truck size={18} />
    </div>
    <div>
      <b>{v.immatriculation}</b>
      <small>{v.marque || ""} {v.modele || ""}</small>
    </div>
    <span className="location">{v.kilometrage ?? "—"} km</span>
  </div>
))}
  </section>
)}      
{activeSection === "Tableau de bord" && <>
  
      {stats.pending > 0 && (
 <section className="panel" style={{
  border: "2px solid #d97706",
  marginBottom: "18px"
}}>
  <div className="panel-head">
    <div>
      <h3>⚠️ Pleins à vérifier : {stats.pending}</h3>
      <p>Des déclarations de carburant attendent votre validation.</p>
    </div>
    <button
      className="primary"
      onClick={() => {
        setActiveSection("ESSENCE");
      setFuelCategory("pending");
      }}
    >
      Voir les pleins
    </button>
  </div>
</section>
)}
      <div className="stats">
        <div className="stat">
          <span className="stat-icon"><Truck /></span>
          <small>Véhicules</small><strong>{stats.vehicles}</strong>
        </div>
        <div className="stat">
          <span className="stat-icon amber"><Fuel /></span>
          <small>Pleins à valider</small><strong>{stats.pending}</strong>
        </div>
        <div className="stat">
          <span className="stat-icon red"><AlertTriangle /></span>
          <small>Anomalies ouvertes</small><strong>{stats.anomalies}</strong>
        </div>
        <div className="stat">
          <span className="stat-icon green"><CalendarClock /></span>
          <small>Échéances à suivre</small><strong>{stats.events}</strong>
        </div>
      </div>
      {err && <div className="notice warning">{err}</div>}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Parc automobile</h3>
            <p>Ajouter et consulter les véhicules.</p>
          </div>
          <Truck />
        </div>
        <button className="primary"
          onClick={() => {
            setShowAddVehicle(!showAddVehicle);
            setVehicleMsg("");
          }}>
          {showAddVehicle ? <X size={17} /> : <Plus size={17} />}
          {showAddVehicle ? "Fermer le formulaire" : "Ajouter un véhicule"}
        </button>
        {showAddVehicle && (
          <form className="form" onSubmit={addVehicle}
            style={{ marginTop: "18px" }}>
            <h3>Informations du véhicule</h3>
            <label>
  Photo du véhicule
  <input
    type="file"
    accept="image/*"
    onChange={(e) => {
      const file = e.target.files?.[0] || null;
      setNewVehiclePhoto(file);
      setPhotoPreview(file ? URL.createObjectURL(file) : "");
    }}
  />
</label>

{photoPreview && (
  <div style={{ marginTop: "12px" }}>
    <img
      src={photoPreview}
      alt="Aperçu du véhicule"
      style={{
        width: "100%",
        maxWidth: "320px",
        maxHeight: "220px",
        objectFit: "cover",
        borderRadius: "12px"
      }}
    />
  </div>
)}
            <div className="two">
              <label>Immatriculation *
                <input name="immatriculation"
                  value={newVehicle.immatriculation}
                  onChange={updateNewVehicle}
                  placeholder="AB-123-CD" required />
              </label>
              <label>Kilométrage initial *
                <input type="number" min="0" step="1"
                  name="kilometrage"
                  value={newVehicle.kilometrage}
                  onChange={updateNewVehicle}
                  placeholder="35000" required />
              </label>
            </div>
            <div className="two">
              <label>Marque
                <input name="marque" value={newVehicle.marque}
                  onChange={updateNewVehicle} />
              </label>
              <label>Modèle
                <input name="modele" value={newVehicle.modele}
                  onChange={updateNewVehicle} />
              </label>
            </div>
      <div className="two">
  <label>Catégorie
    <input
      name="categorie"
      value={newVehicle.categorie}
      onChange={updateNewVehicle}
    />
  </label>
</div>
            <div className="two">
              <label>Date de visite périodique
                <input type="date" name="date_visite_periodique"
                  value={newVehicle.date_visite_periodique}
                  onChange={updateNewVehicle} />
              </label>
              <label>Date de contrôle technique
                <input type="date" name="date_controle_technique"
                  value={newVehicle.date_controle_technique}
                  onChange={updateNewVehicle} />
              </label>
            </div>
                        <h3>Affectation géographique</h3>

            <label>Ville
              <input
                name="ville"
                value={newVehicle.ville}
                onChange={updateNewVehicle}
                placeholder="Ex : Ajaccio"
              />
            </label>

            <label>Territoire
              <select
                name="type_territoire"
                value={newVehicle.type_territoire}
                onChange={updateNewVehicle}
              >
                <option value="">Métropole / Non précisé</option>
                <option value="DOM">DOM</option>
                <option value="TOM">TOM</option>
              </select>
            </label>

            <label>Détachement de rattachement
              <select
                name="detachement_id"
                value={newVehicle.detachement_id}
                onChange={updateNewVehicle}
              >
                <option value="">Choisir un détachement</option>
                {detachements.filter(d => d.actif).map(d => (
                  <option key={d.id} value={d.id}>
                    {d.nom} — {d.ville}
                  </option>
                ))}
              </select>
            </label>

            <label>Localisation actuelle
              <input
                name="localisation_detaillee"
                value={newVehicle.localisation_detaillee}
                onChange={updateNewVehicle}
                placeholder="Ex : Parking de la caserne"
              />
            </label>

            <h3>Affectation atelier auto</h3>

            <label>Atelier auto rattaché
              <select
                name="atelier_auto_id"
                value={newVehicle.atelier_auto_id}
                onChange={updateNewVehicle}
              >
                <option value="">Choisir un atelier</option>
                {ateliersAuto.filter(a => a.actif).map(a => (
                  <option key={a.id} value={a.id}>
                    {a.nom} — {a.ville}
                  </option>
                ))}
              </select>
            </label>
            <button className="primary full" disabled={vehicleBusy}>
              {vehicleBusy ? "Enregistrement…" : "Enregistrer le véhicule"}
            </button>
            {vehicleMsg && <div className="notice">{vehicleMsg}</div>}
          </form>
        )}
      
{vehicles.length === 0 ? (
  <p className="empty">
    Aucun véhicule enregistré pour le moment.
  </p>
) : (
  <div className="vehicle-inventory">
    {vehicles.map(v => (
      <div
        className="vehicle-card"
        key={v.id}
        onClick={() => {
          setSelectedVehicle(v);
          setVehicleTab("Informations");
          setQrLink("");
          setQrMsg("");
        }}
      >
        <div className="vehicle-card-photo">
         {v.photo_url ? (
  <img
    src={`${import.meta.env.BASE_URL}${v.photo_url}`}
    alt={`${v.marque} ${v.modele}`}
    className="vehicle-card-image"
  />
) : (
  <div className="vehicle-card-photo-placeholder">
    <Truck size={64} />
    <span>{v.marque} {v.modele}</span>
  </div>
)}

          <div className="vehicle-card-overlay">
            <strong>{v.immatriculation}</strong>
            <span>{v.kilometrage ?? "—"} km</span>
            <span>
              {v.localisation || v.lieu_stationnement || "Localisation non renseignée"}
            </span>
          </div>
        </div>

        <div className="vehicle-card-info">
          <strong>{v.marque} {v.modele}</strong>
          <span>{v.categorie || "Véhicule"}</span>
          <span>{v.etat_service || "État non renseigné"}</span>
               </div>
      </div>
    ))}
  </div>
)}

      </section>
      <div className="notice info">
        <QrCode size={18} />
        Les QR codes sont disponibles dans les fiches véhicules.
      </div>
                                    </>}
      </div>
    </div>
  </div>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);
  const [mode, setMode] = useState(
    new URLSearchParams(window.location.search).get("v")
      ? "driver" : "admin"
  );
  const params = new URLSearchParams(window.location.search);
  const qrToken = params.get("v");
  const admin = params.get("admin") === "1" ||
    window.location.hash === "#admin";
  useEffect(() => {
    if (!supabase) {
      setReady(true);
      setAccessChecked(true);
      return;
    }
    let active = true;
    const checkAccess = async (currentSession) => {
      if (!active) return;
      setSession(currentSession);
      setAuthorized(false);
      setAccessChecked(false);
      if (!currentSession) {
        setAccessChecked(true);
        return;
      }
      const { data, error } = await supabase
        .from("moderators")
        .select("role")
        .eq("user_id", currentSession.user.id)
        .maybeSingle();
      if (!active) return;
      setAuthorized(
        !error && ["admin", "moderator"].includes(data?.role)
      );
      setAccessChecked(true);
    };
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setReady(true);
        checkAccess(data.session);
      }
    });
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (event === "SIGNED_IN") return;
      checkAccess(currentSession);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setAuthorized(false);
    setMode("driver");
    history.replaceState(null, "", window.location.pathname);
  };
  return (
    <>
      <Header />
      <main>
        {!ready ? (
          <div className="panel">Chargement…</div>
        ) : mode === "driver" && !admin ? (
          <>
            <div className="intro">
              <p className="eyebrow">ESPACE CHAUFFEUR</p>
              <h1>Déclaration de carburant</h1>
              <p className="muted">
                Scannez le QR code du véhicule pour enregistrer un plein.
              </p>
            </div>
            <DriverForm token={qrToken} />
          </>
        ) : !session ? (
          <>
            <div className="intro">
              <p className="eyebrow">ACCÈS RÉSERVÉ</p>
              <h1>Administration de la flotte</h1>
              <p className="muted">
                Connectez-vous avec une adresse e-mail autorisée.
              </p>
            </div>
            <AdminLogin onLogin={async (newSession) => {
              setSession(newSession);
              const { data, error } = await supabase
                .from("moderators")
                .select("role")
                .eq("user_id", newSession.user.id)
                .maybeSingle();
              setAuthorized(
                !error && ["admin", "moderator"].includes(data?.role)
              );
              setAccessChecked(true);
            }} />
          </>
        ) : !accessChecked ? (
          <div className="panel">Vérification des autorisations…</div>
        ) : authorized ? (
          <Dashboard session={session} onLogout={logout} />
        ) : (
          <div className="panel">
            <h2>Accès non autorisé</h2>
            <p>Cette adresse e-mail n'est pas autorisée à accéder à l'administration.</p>
            <button className="primary" onClick={logout}>
              Se déconnecter
            </button>
          </div>
        )}
      </main>
     <footer>
  <span>
    AUTO TROYES · Gestion sécurisée du parc automobile
  </span>
</footer>
    </>
  );
}
