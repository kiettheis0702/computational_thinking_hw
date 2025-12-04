import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import "./index.css";
import { auth, isFirebaseConfigured } from "./firebase";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
} from "firebase/auth";

// Fix Leaflet marker assets in Vite
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl });

// Haversine distance (km)
function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Weather description by WMO code (ASCII to avoid encoding issues)
const WMO = {
  0: "Troi quang",
  1: "It may",
  2: "Co may",
  3: "U am",
  45: "Suong mu",
  48: "Suong mu dong bang",
  51: "Mua phun nhe",
  53: "Mua phun",
  55: "Mua phun to",
  56: "Mua phun bang nhe",
  57: "Mua phun bang to",
  61: "Mua nhe",
  63: "Mua vua",
  65: "Mua to",
  66: "Mua bang nhe",
  67: "Mua bang to",
  71: "Tuyet nhe",
  73: "Tuyet vua",
  75: "Tuyet to",
  80: "Mua rao nhe",
  81: "Mua rao vua",
  82: "Mua rao to",
  95: "Co dong",
  96: "Dong kem mua da nhe",
  99: "Dong kem mua da to",
};

const describeWeather = (code) => WMO[code] ?? "Khong ro";

// recenters map when center changes
function Recenter({ center }) {
  const map = useMap();
  map.setView(center, 16);
  return null;
}

function App() {
  const [query, setQuery] = useState("Ho Chi Minh City");
  const [center, setCenter] = useState([10.7769, 106.7009]);
  const [pois, setPois] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [weather, setWeather] = useState(null); // {temp, feels, wind, humidity, code, desc, time}
  const [translatorOpen, setTranslatorOpen] = useState(false);
  const [enInput, setEnInput] = useState("");
  const [viOutput, setViOutput] = useState("");
  const [translating, setTranslating] = useState(false);
  const [transError, setTransError] = useState("");
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("signin"); // signin | signup | reset
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      setAuthError("Firebase chua duoc cau hinh. Vui long cap nhat file .env voi thong tin Firebase hop le.");
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError("");
      setAuthLoading(false);
      setAuthReady(true);
      setError("");
    });

    return () => unsubscribe();
  }, []);

  const friendlyAuthError = (code) => {
    switch (code) {
      case "auth/invalid-credential":
      case "auth/invalid-login-credentials":
        return "Sai email hoac mat khau. Vui long kiem tra lai.";
      case "auth/email-already-in-use":
        return "Email nay da duoc dang ky. Vui long dang nhap hoac dung email khac.";
      case "auth/weak-password":
        return "Mat khau qua yeu. Can it nhat 6 ky tu.";
      case "auth/invalid-email":
        return "Dinh dang email khong hop le.";
      case "auth/user-not-found":
        return "Khong tim thay tai khoan voi email nay.";
      case "auth/wrong-password":
        return "Mat khau khong dung.";
      case "auth/too-many-requests":
        return "Qua nhieu lan thu. Vui long doi mot lat.";
      case "auth/network-request-failed":
        return "Loi ket noi mang. Kiem tra internet va thu lai.";
      case "auth/operation-not-allowed":
        return "Chuc nang nay chua duoc bat. Vui long lien he admin.";
      default:
        return `Loi: ${code || "Khong xac dinh"}. Thu lai sau.`;
    }
  };

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password) => {
    return password.length >= 6;
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");

    if (!isFirebaseConfigured || !auth) {
      setAuthError("Firebase chua duoc cau hinh dung. Kiem tra file .env");
      return;
    }

    if (!email.trim()) {
      setAuthError("Vui long nhap email.");
      return;
    }

    if (!validateEmail(email)) {
      setAuthError("Dinh dang email khong hop le.");
      return;
    }

    // Handle password reset
    if (authMode === "reset") {
      try {
        setAuthLoading(true);
        await sendPasswordResetEmail(auth, email);
        setAuthSuccess("Email dat lai mat khau da duoc gui! Kiem tra hop thu.");
        setAuthMode("signin");
      } catch (err) {
        setAuthError(friendlyAuthError(err.code));
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    if (!password.trim()) {
      setAuthError("Vui long nhap mat khau.");
      return;
    }

    if (!validatePassword(password)) {
      setAuthError("Mat khau can it nhat 6 ky tu.");
      return;
    }

    if (authMode === "signup" && password !== confirmPassword) {
      setAuthError("Mat khau xac nhan khong khop.");
      return;
    }

    try {
      setAuthLoading(true);
      setAuthError("");
      
      if (authMode === "signup") {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        // Send verification email
        await sendEmailVerification(userCredential.user);
        setAuthSuccess("Dang ky thanh cong! Email xac nhan da duoc gui.");
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        setAuthSuccess("Dang nhap thanh cong!");
      }
      
      // Clear form
      setEmail("");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error("Auth error:", err);
      setAuthError(friendlyAuthError(err.code));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!auth) return;
    
    try {
      setAuthLoading(true);
      setAuthError("");
      await signOut(auth);
      setAuthSuccess("Da dang xuat thanh cong!");
    } catch (err) {
      console.error(err);
      setAuthError("Khong the dang xuat. Thu lai sau.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth || !user) return;
    
    try {
      setAuthLoading(true);
      await sendEmailVerification(user);
      setAuthSuccess("Email xac nhan da duoc gui lai!");
    } catch (err) {
      setAuthError("Khong the gui email. Thu lai sau.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSearch = async (manualQuery) => {
    if (!user) {
      setError("Vui long dang nhap de su dung tim kiem.");
      return;
    }
    const placeName = manualQuery ?? query;
    if (!placeName.trim()) return;

    try {
      setLoading(true);
      setError("");
      setPois([]);
      setWeather(null);

      // 1) Geocode with Nominatim (prefer Vietnam results)
      const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        placeName
      )}&countrycodes=vn&limit=1`;
      const resGeo = await fetch(nominatimUrl, {
        headers: { "Accept-Language": "vi" },
      });
      const geoData = await resGeo.json();
      if (!geoData.length) {
        setError("Khong tim thay dia diem. Thu ten khac nhe.");
        setLoading(false);
        return;
      }
      const lat = parseFloat(geoData[0].lat);
      const lon = parseFloat(geoData[0].lon);
      setCenter([lat, lon]);

      // 2) Get POIs from Overpass (amenity / shop / tourism within 1km)
      const overpassQuery = `
        [out:json][timeout:25];
        (
          node["amenity"](around:1000,${lat},${lon});
          node["shop"](around:1000,${lat},${lon});
          node["tourism"](around:1000,${lat},${lon});
        );
        out body;
      `;
      const overpassUrl =
        "https://overpass-api.de/api/interpreter?data=" +
        encodeURIComponent(overpassQuery);
      const resPOI = await fetch(overpassUrl);
      const poiJson = await resPOI.json();
      const elements = poiJson.elements || [];
      const poiList = elements
        .filter((el) => el.type === "node" && el.tags && el.tags.name)
        .map((el) => {
          const d = distanceKm(lat, lon, el.lat, el.lon);
          const tags = el.tags || {};
          const category = tags.amenity || tags.shop || tags.tourism || "POI";
          return {
            id: el.id,
            name: tags.name,
            lat: el.lat,
            lon: el.lon,
            category,
            distanceKm: d,
          };
        })
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 5);
      setPois(poiList);

      // 3) Live weather from Open-Meteo (no API key needed)
      const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`;
      const resWx = await fetch(wxUrl);
      const wx = await resWx.json();

      if (resWx.ok && wx?.current) {
        const current = wx.current;
        setWeather({
          temp: current.temperature_2m,
          feels: current.apparent_temperature,
          humidity: current.relative_humidity_2m,
          wind: current.wind_speed_10m, // already km/h
          desc: describeWeather(current.weather_code),
          code: current.weather_code,
          time: current.time,
        });
      } else {
        console.warn("Weather response missing:", wx);
        setWeather(null);
      }

      setLoading(false);
    } catch (e) {
      console.error(e);
      setError("Co loi xay ra khi goi API.");
      setLoading(false);
    }
  };

  const handleExample = () => {
    const example = "Ho Chi Minh City";
    setQuery(example);
    handleSearch(example);
  };

  const handleTranslate = async () => {
    if (!enInput.trim()) {
      setTransError("Nhap mot cau tieng Anh de dich.");
      return;
    }

    try {
      setTransError("");
      setViOutput("");
      setTranslating(true);

      const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        enInput
      )}&langpair=en|vi`;
      const res = await fetch(apiUrl);
      const data = await res.json();
      const translated = data?.responseData?.translatedText;

      if (!translated) {
        throw new Error("Missing translation");
      }

      setViOutput(translated);
    } catch (e) {
      console.error(e);
      setTransError("Khong the dich ngay luc nay. Thu lai sau nhe.");
    } finally {
      setTranslating(false);
    }
  };

  const featuresLocked = !user;

  return (
    <div className="app">
      <div className="sidebar">
        <h1>Tim POI o Viet Nam</h1>
        <p className="description">
          Nhap ten dia diem de xem 5 POI gan nhat va thoi tiet hien tai.
        </p>

        <div className="auth-card">
          <div className="auth-top">
            <div>
              <div className="auth-title">Tai khoan Firebase</div>
              <div className="auth-sub">Dang ky hoac dang nhap de su dung</div>
            </div>
            {authReady && (
              <span
                className={`auth-pill ${user ? "auth-pill-ok" : !isFirebaseConfigured ? "auth-pill-error" : "auth-pill-muted"}`}
              >
                {user ? "Da dang nhap" : !isFirebaseConfigured ? "Chua cau hinh" : "Khach"}
              </span>
            )}
          </div>

          {!isFirebaseConfigured ? (
            <div className="auth-config-warning">
              <div className="config-warning-icon">⚠️</div>
              <div className="config-warning-text">
                <strong>Firebase chua duoc cau hinh!</strong>
                <p>Vui long cap nhat file <code>.env</code> voi thong tin Firebase:</p>
                <ul>
                  <li>VITE_FIREBASE_API_KEY</li>
                  <li>VITE_FIREBASE_AUTH_DOMAIN</li>
                  <li>VITE_FIREBASE_PROJECT_ID</li>
                  <li>VITE_FIREBASE_APP_ID</li>
                </ul>
              </div>
            </div>
          ) : user ? (
            <div className="auth-logged">
              <div className="auth-user-info">
                <div className="auth-email">{user.email}</div>
                {!user.emailVerified && (
                  <div className="auth-unverified">
                    <span>Email chua xac nhan</span>
                    <button 
                      className="btn-link"
                      onClick={handleResendVerification}
                      disabled={authLoading}
                    >
                      Gui lai
                    </button>
                  </div>
                )}
                {user.emailVerified && (
                  <div className="auth-verified">✓ Da xac nhan email</div>
                )}
              </div>
              <button
                className="btn btn-secondary auth-logout"
                onClick={handleLogout}
                disabled={authLoading}
              >
                {authLoading ? "Dang xuat..." : "Dang xuat"}
              </button>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleAuthSubmit}>
              <div className="auth-tabs">
                <button
                  type="button"
                  className={`auth-tab ${authMode === "signin" ? "active" : ""}`}
                  onClick={() => { setAuthMode("signin"); setAuthError(""); setAuthSuccess(""); }}
                >
                  Dang nhap
                </button>
                <button
                  type="button"
                  className={`auth-tab ${authMode === "signup" ? "active" : ""}`}
                  onClick={() => { setAuthMode("signup"); setAuthError(""); setAuthSuccess(""); }}
                >
                  Dang ky
                </button>
                <button
                  type="button"
                  className={`auth-tab ${authMode === "reset" ? "active" : ""}`}
                  onClick={() => { setAuthMode("reset"); setAuthError(""); setAuthSuccess(""); }}
                >
                  Quen MK
                </button>
              </div>

              <label className="label">Email</label>
              <input
                className="search-input auth-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@domain.com"
                disabled={authLoading}
                autoComplete="email"
              />

              {authMode !== "reset" && (
                <>
                  <label className="label">Mat khau</label>
                  <div className="password-field">
                    <input
                      className="search-input auth-input"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder=">= 6 ky tu"
                      disabled={authLoading}
                      autoComplete={
                        authMode === "signup" ? "new-password" : "current-password"
                      }
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword ? "An" : "Hien"}
                    </button>
                  </div>
                </>
              )}

              {authMode === "signup" && (
                <>
                  <label className="label">Xac nhan mat khau</label>
                  <input
                    className="search-input auth-input"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhap lai mat khau"
                    disabled={authLoading}
                    autoComplete="new-password"
                  />
                </>
              )}

              {authError && <div className="error">{authError}</div>}
              {authSuccess && <div className="success">{authSuccess}</div>}

              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={authLoading}
              >
                {authLoading
                  ? "Dang xu ly..."
                  : authMode === "signup"
                  ? "Dang ky"
                  : authMode === "reset"
                  ? "Gui email dat lai"
                  : "Dang nhap"}
              </button>
            </form>
          )}

          {authSuccess && user && <div className="success auth-success">{authSuccess}</div>}
        </div>

        <label className="label">Ten dia diem</label>
        <input
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Vi du: Ho Chi Minh City, Ha Noi..."
          disabled={featuresLocked || loading}
        />

        <div className="button-row">
          <button
            className="btn btn-primary"
            onClick={() => handleSearch()}
            disabled={loading || featuresLocked}
          >
            {loading ? "Dang tim..." : "Tim"}
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleExample}
            disabled={featuresLocked}
          >
            Vi du
          </button>
        </div>

        {featuresLocked && (
          <div className="locked-note">
            Dang nhap de tim POI va xem thoi tiet.
          </div>
        )}

        {error && <div className="error">{error}</div>}

        {weather && (
          <div className="weather-card">
            <div className="weather-left">
              <div className="wx-temp">{Math.round(weather.temp)}&deg;C</div>
              <div className="wx-desc">{weather.desc}</div>
              <div className="wx-feels">
                Cam giac: {Math.round(weather.feels)}&deg;C
              </div>
            </div>
            <div className="weather-right">
              <div>Do am: {Math.round(weather.humidity)}%</div>
              <div>Gio: {Math.round(weather.wind)} km/h</div>
              <div className="wx-time">
                Cap nhat: {new Date(weather.time).toLocaleTimeString()}
              </div>
            </div>
          </div>
        )}

        <div className="poi-count">
          {pois.length ? `(${pois.length})` : "(0)"}
        </div>

        <div className="poi-list">
          {pois.map((poi) => (
            <div key={poi.id} className="poi-item">
              <div>
                <div className="poi-name">{poi.name}</div>
                <div className="poi-category">{poi.category}</div>
              </div>
              <div className="poi-distance">
                {poi.distanceKm.toFixed(2)} km
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="map-wrapper">
        <MapContainer center={center} zoom={16} scrollWheelZoom={true}>
          <Recenter center={center} />
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {pois.map((poi) => (
            <Marker key={poi.id} position={[poi.lat, poi.lon]}>
              <Popup>
                <strong>{poi.name}</strong>
                <br />
                {poi.category}
                <br />
                {poi.distanceKm.toFixed(2)} km
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      <div className="translator">
        {translatorOpen ? (
          <div className="translator-card">
            <div className="translator-header">
              <div>
                <div className="translator-title">Dich nhanh</div>
                <div className="translator-sub">Anh -&gt; Viet</div>
              </div>
              <button
                className="translator-close"
                onClick={() => setTranslatorOpen(false)}
                aria-label="Dong dich"
              >
                &times;
              </button>
            </div>

            <label className="label translator-label">Nhap tieng Anh</label>
            <textarea
              className="translator-input"
              rows="3"
              value={enInput}
              onChange={(e) => setEnInput(e.target.value)}
              placeholder="Vi du: The weather is nice today"
            />

            <button
              className="btn translator-btn"
              onClick={handleTranslate}
              disabled={translating}
            >
              {translating ? "Dang dich..." : "Dich sang Tieng Viet"}
            </button>

            {transError && <div className="translator-error">{transError}</div>}

            {viOutput && (
              <div className="translator-output">
                <div className="translator-output-label">Tieng Viet</div>
                <p>{viOutput}</p>
              </div>
            )}
          </div>
        ) : (
          <button
            className="translator-toggle"
            onClick={() => setTranslatorOpen(true)}
          >
            Dich nhanh
          </button>
        )}
      </div>
    </div>
  );
}

export default App;
