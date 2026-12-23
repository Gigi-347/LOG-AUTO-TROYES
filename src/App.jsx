import React, { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import {
  Truck, Fuel, CalendarClock, ShieldCheck,
  AlertTriangle, MapPin, LogIn, QrCode
} from "lucide-react";
const money = (v) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(Number(v || 0));
const dateFR = (v) =>
  v ? new Date(v).toLocaleDateString("fr-FR") : "—";
function Header() {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-icon"><Truck size={22} /></div>
        <div>
          <b>LOG AUTO <span>TROYES</span></b>
          <small>Gestion de parc automobile</small>
        </div>
      </div>
      <div className="secure">
        <ShieldCheck size={16} /> Espace de gestion
      </div>
    </header>
  );
}
function DriverForm({ token }) {
  const [form, setForm] = useState({
    driver_name: "",
    date: new Date().toISOString().slice(0, 16),
    liters: "",
    total_price: "",
    mileage: "",
    station: "",
    note: ""
  });
  const [receipt, setReceipt] = useState(null);
  const [vehicle, setVehicle] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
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
  const update = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (!supabase) throw new Error("Site non relié à Supabase.");
      let receipt_path = null;
      if (receipt) {
        const ext = receipt.name.split(".").pop().toLowerCase();
        const path = `${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from("fuel-receipts")
          .upload(path, receipt, { upsert: false });
        if (error) throw error;
        receipt_path = path;
      }
      const { error } = await supabase.functions.invoke("driver-submit", {
        body: {
          action: "fuel",
          token,
          ...form,
          fuel_date: new Date(form.date).toISOString(),
          receipt_path
        }
      });
      if (error) throw error;
      setMessage("Votre plein a été transmis pour validation.");
      setForm({
        driver_name: "",
        date: new Date().toISOString().slice(0, 16),
        liters: "",
        total_price: "",
        mileage: "",
        station: "",
        note: ""
      });
      setReceipt(null);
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
  return (
    <div className="driver-wrap">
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
            <h3>Déclarer un plein</h3>
            <p>Les informations seront envoyées au modérateur.</p>
          </div>
        </div>
        <label>Nom du chauffeur
          <input name="driver_name" value={form.driver_name}
            onChange={update} required />
        </label>
        <div className="two">
          <label>Date et heure
            <input type="datetime-local" name="date"
              value={form.date} onChange={update} required />
          </label>
          <label>Station-service
            <input name="station" value={form.station}
              onChange={update} required />
          </label>
        </div>
        <div className="three">
          <label>Litres
            <input type="number" step="0.01" min="0.01"
              name="liters" value={form.liters}
              onChange={update} required />
          </label>
          <label>Prix total (€)
            <input type="number" step="0.01" min="0"
              name="total_price" value={form.total_price}
              onChange={update} required />
          </label>
          <label>Km compteur
            <input type="number" min="0" name="mileage"
              value={form.mileage} onChange={update} required />
          </label>
        </div>
        <label>Photo du ticket
          <input type="file" accept="image/*,.pdf"
            onChange={e => setReceipt(e.target.files?.[0] || null)} />
        </label>
        <label>Commentaire facultatif
          <textarea name="note" value={form.note}
            onChange={update} rows="2" />
        </label>
        <button className="primary full" disabled={busy}>
          {busy ? "Envoi…" : "Envoyer le plein"}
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
function Dashboard({ session }) {
  const [stats, setStats] = useState({
    vehicles: 0, pending: 0, anomalies: 0, events: 0
  });
  const [fuels, setFuels] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [vehicleTab, setVehicleTab] = useState("Informations");
  const [err, setErr] = useState("");
  const [role, setRole] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteMsg, setInviteMsg] = useState("");
  const [qrBusy, setQrBusy] = useState(false);
  const [qrLink, setQrLink] = useState("");
  const [qrMsg, setQrMsg] = useState("");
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
  const generateQr = async () => {
    if (!selectedVehicle || role !== "admin") return;
    setQrBusy(true);
    setQrMsg("");
    setQrLink("");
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
      setQrLink(data.qr_url);
      setQrMsg("QR code créé. Conservez ce lien précieusement.");
    } catch (error) {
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
  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const [v, p, a, f] = await Promise.all([
        supabase.from("vehicles")
          .select("*", { count: "exact", head: true }),
        supabase.from("fuel_entries")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase.from("anomalies")
          .select("*", { count: "exact", head: true })
          .eq("status", "open"),
        supabase.from("fuel_entries")
          .select("id,created_at,driver_name,liters,total_price,status,vehicles(immatriculation)")
          .order("created_at", { ascending: false })
          .limit(8)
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
      setFuels(f.data || []);
      const vv = await supabase.from("vehicles")
        .select(`
          id, immatriculation, marque, modele, localisation,
          lieu_stationnement, kilometrage, plaque_militaire,
          categorie, date_mise_en_service, etat_service,
          stationnement_habituel, unite_proprietaire,
          unite_detentrice, date_visite_periodique,
          date_controle_technique
        `)
        .order("immatriculation");
      if (vv.error) {
        setErr("Impossible de charger les véhicules : " + vv.error.message);
        return;
      }
      setVehicles(vv.data || []);
    })();
  }, []);
  const logout = () => supabase.auth.signOut();
  const validate = async (id, status) => {
    const { error } = await supabase.from("fuel_entries")
      .update({
        status,
        reviewed_by: session.user.id,
        reviewed_at: new Date().toISOString()
      })
      .eq("id", id);
    if (error) {
      setErr(error.message);
    } else {
      setFuels(rows => rows.map(x =>
        x.id === id ? { ...x, status } : x
      ));
    }
  };
  if (selectedVehicle) {
    const v = selectedVehicle;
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
        <h1>{v.marque} {v.modele}</h1>
        <p className="muted">{v.immatriculation}</p>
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
                <button className="secondary"
                  onClick={copyQrLink}>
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
        <div style={{
          display: "flex", gap: "8px",
          flexWrap: "wrap", margin: "20px 0"
        }}>
          {["Informations", "Entretiens", "Anomalies", "Cartes essence", "Documents"].map(tab => (
            <button key={tab}
              className={vehicleTab === tab ? "primary" : "secondary"}
              onClick={() => setVehicleTab(tab)}>
              {tab}
            </button>
          ))}
        </div>
        <section className="panel">
          <h2>{vehicleTab}</h2>
          {vehicleTab === "Informations" && (
            <div>
              <p><b>Immatriculation :</b> {v.immatriculation}</p>
              <p><b>Marque :</b> {v.marque}</p>
              <p><b>Modèle :</b> {v.modele}</p>
              <p><b>Localisation :</b> {v.lieu_stationnement || v.localisation || "Non renseignée"}</p>
              <p><b>Kilométrage :</b> {v.kilometrage ?? "Non renseigné"}</p>
              <p><b>Plaque militaire :</b> {v.plaque_militaire || "Non renseignée"}</p>
              <p><b>Catégorie :</b> {v.categorie || "Non renseignée"}</p>
              <p><b>Date de mise en service :</b> {dateFR(v.date_mise_en_service)}</p>
              <p><b>État de service :</b> {v.etat_service || "Non renseigné"}</p>
              <p><b>Stationnement habituel :</b> {v.stationnement_habituel || "Non renseigné"}</p>
              <p><b>Unité propriétaire :</b> {v.unite_proprietaire || "Non renseignée"}</p>
              <p><b>Unité détentrice :</b> {v.unite_detentrice || "Non renseignée"}</p>
              <p><b>Visite périodique :</b> {dateFR(v.date_visite_periodique)}</p>
              <p><b>Contrôle technique :</b> {dateFR(v.date_controle_technique)}</p>
            </div>
          )}
          {vehicleTab !== "Informations" && (
            <p className="empty">
              Cette rubrique sera activée dans une prochaine étape.
            </p>
          )}
        </section>
      </div>
    );
  }
  return (
    <div className="admin">
      <div className="dash-head">
        <div>
          <p className="eyebrow">VUE D'ENSEMBLE</p>
          <h1>Tableau de bord</h1>
          <p className="muted">Suivi de votre parc automobile</p>
        </div>
        <button className="secondary" onClick={logout}>Déconnexion</button>
      </div>
      {role === "admin" && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Ajouter un modérateur</h3>
              <p>Une invitation sécurisée sera envoyée par e-mail.</p>
            </div>
          </div>
          <form onSubmit={inviteModerator}>
            <label>Adresse e-mail du modérateur
              <input type="email" value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                required placeholder="nom@entreprise.fr" />
            </label>
            <button className="primary" disabled={inviteBusy}>
              {inviteBusy ? "Envoi…" : "Envoyer l'invitation"}
            </button>
            {inviteMsg && <div className="notice">{inviteMsg}</div>}
          </form>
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
      <div className="content-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Derniers pleins déclarés</h3>
              <p>Validation des déclarations chauffeurs</p>
            </div>
            <Fuel />
          </div>
          {fuels.length === 0 ? (
            <p className="empty">Aucun plein enregistré pour le moment.</p>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Date</th><th>Véhicule</th><th>Chauffeur</th>
                    <th>Litres</th><th>Total</th><th>Statut / action</th>
                  </tr>
                </thead>
                <tbody>
                  {fuels.map(f => (
                    <tr key={f.id}>
                      <td>{dateFR(f.created_at)}</td>
                      <td>{f.vehicles?.immatriculation || "—"}</td>
                      <td>{f.driver_name}</td>
                      <td>{f.liters} L</td>
                      <td>{money(f.total_price)}</td>
                      <td>
                        {f.status === "pending" ? (
                          <div className="actions">
                            <button className="mini approve"
                              onClick={() => validate(f.id, "approved")}>
                              Valider
                            </button>
                            <button className="mini reject"
                              onClick={() => validate(f.id, "rejected")}>
                              Refuser
                            </button>
                          </div>
                        ) : (
                          <span className={"tag " + (f.status === "approved" ? "green" : "red")}>
                            {f.status === "approved" ? "Validé" : "Refusé"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Parc automobile</h3>
              <p>Choisissez un véhicule pour ouvrir sa fiche.</p>
            </div>
            <MapPin />
          </div>
          {vehicles.length === 0 ? (
            <p className="empty">Aucun véhicule enregistré pour le moment.</p>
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
              <span className="location">
                {v.lieu_stationnement || v.localisation || "Non renseigné"}
              </span>
            </div>
          ))}
        </section>
      </div>
      <div className="notice info">
        <QrCode size={18} />
        Les QR codes sont disponibles dans les fiches véhicules.
        Les autres rubriques seront ajoutées aux prochaines étapes.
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
          <Dashboard session={session} />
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
        LOG AUTO TROYES · Gestion sécurisée du parc automobile
      </footer>
    </>
  );
}
