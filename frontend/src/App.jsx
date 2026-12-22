
import { useEffect, useState } from "react";
import {
  Activity, AlertTriangle, Boxes, Package,
  Search, RefreshCw, Pill, Plus, X, Pencil, Trash2, FileText
} from "lucide-react";
import "./App.css";
import { apiFetch } from "./api";
import { LogOut } from "lucide-react";

const API_URL = "http://127.0.0.1:8000";


const formatPrice = (price) => {
  if (price === null || price === undefined || price === "") {
    return "—";
  }

  return Number(price).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};


const emptyForm = {
  name: "",
  manufacturer: "",
  strength: "",
  dosage_form: "",
  ndc: "",
  package_size: "",
  package_count: "",
  quantity: "",
  reorder_level: "",
  package_price: "",
  unit_price: "",
  expiration_date: "",
  supplier: "",
};

function App() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [invalidFields, setInvalidFields] = useState([]);
  const [formSuccess, setFormSuccess] = useState("");


  const [medications, setMedications] = useState([]);
  const [search, setSearch] = useState("");
  const [activePage, setActivePage] = useState("medications");

  const [invoiceFile, setInvoiceFile] = useState(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceData, setInvoiceData] = useState(null);
  const [invoiceMatches, setInvoiceMatches] = useState([]);
  const [invoiceMatchLoading, setInvoiceMatchLoading] = useState(false);
  const [invoiceMatchError, setInvoiceMatchError] = useState("");
  const [invoiceManualMatches, setInvoiceManualMatches] = useState({});
  const [invoiceError, setInvoiceError] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [movements, setMovements] = useState([]);
  const [showStockForm, setShowStockForm] = useState(false);
  const [stockForm, setStockForm] = useState({
    medication_id: "",
    movement_type: "received",
    quantity: "",
    bottle_count: "",
    reason: "",
  });
  const [stockError, setStockError] = useState("");
  const [invalidStockFields, setInvalidStockFields] = useState([]);
  const [stockSuccess, setStockSuccess] = useState("");
  const [stockLoading, setStockLoading] = useState(false);

  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(sessionStorage.getItem("medstock_token"))
  );
  const [isDemo, setIsDemo] = useState(
    sessionStorage.getItem("medstock_demo") === "true"
  );
  const [authMode, setAuthMode] = useState("login");
  const [resetToken, setResetToken] = useState(
    new URLSearchParams(window.location.hash.slice(1)).get("reset-token") || ""
  );
  const [resetMessage, setResetMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authForm, setAuthForm] = useState({
    store_name: "",
    email: "",
    password: "",
  });

  const handleLogout = () => {
    sessionStorage.removeItem("medstock_token");
    sessionStorage.removeItem("medstock_demo");

    setIsDemo(false);
    setIsAuthenticated(false);

    setMedications([]);
    setMovements([]);
    setActivePage("medications");
    setActiveFilter("all");
    setSearch("");
    setError("");

    setShowAddForm(false);
    setShowStockForm(false);
    setEditingId(null);
    setFormData({ ...emptyForm });

    setInvoiceFile(null);
    setInvoiceData(null);
    setInvoiceMatches([]);
    setInvoiceManualMatches({});
    setInvoiceError("");
    setInvoiceMatchError("");

    setAuthForm({
      store_name: "",
      email: "",
      password: "",
    });

    setAuthMode("login");
    setAuthError("");
  };

  useEffect(() => {
    const handleSessionExpired = () => {
      sessionStorage.removeItem("medstock_token");
      sessionStorage.removeItem("medstock_demo");

      setIsAuthenticated(false);
      setIsDemo(false);
    };

    window.addEventListener("medstock:session-expired", handleSessionExpired);

    return () => {
      window.removeEventListener("medstock:session-expired", handleSessionExpired);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    const TIMEOUT = 30 * 60 * 1000;
    let inactivityTimer;

    const logoutAfterInactivity = () => {
      handleLogout();
    };

    const resetTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(logoutAfterInactivity, TIMEOUT);
    };

    const events = ["mousedown", "keydown", "touchstart", "scroll"];

    events.forEach((event) => {
      window.addEventListener(event, resetTimer);
    });

    resetTimer();

    return () => {
      clearTimeout(inactivityTimer);

      events.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [isAuthenticated]);

  const handleDemoLogin = async () => {
    sessionStorage.removeItem("medstock_token");
    sessionStorage.removeItem("medstock_demo");

    setAuthError("");
    setAuthLoading(true);

    try {
      const response = await apiFetch("/auth/demo", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not start demo.");
      }

      sessionStorage.setItem("medstock_token", data.access_token);
      sessionStorage.setItem("medstock_demo", "true");

      setIsDemo(true);
      setIsAuthenticated(true);

    } catch (error) {
      setAuthError(error.message || "Could not start demo.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      if (authMode === "register") {
        const registerResponse = await apiFetch("/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(authForm),
        });

        if (!registerResponse.ok) {
          const data = await registerResponse.json();
          throw new Error(data.detail || "Registration failed.");
        }
      }

      const loginResponse = await apiFetch("/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          username: authForm.email,
          password: authForm.password,
        }),
      });

      const loginData = await loginResponse.json();

      if (!loginResponse.ok) {
        throw new Error(loginData.detail || "Login failed.");
      }

      sessionStorage.setItem("medstock_token", loginData.access_token);
      sessionStorage.removeItem("medstock_demo");

      setIsDemo(false);
      setIsAuthenticated(true);

    } catch (error) {
      setAuthError(error.message || "Something went wrong.");
    } finally {
      setAuthLoading(false);
    }
  };


  const handleForgotPassword = async (event) => {
    event.preventDefault();
    setAuthError("");
    setResetMessage("");
    setAuthLoading(true);

    try {
      const response = await apiFetch("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({
          email: authForm.email.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not process your request. Please try again."
        );
      }

      setResetMessage(
        "If an account exists for that email, a password reset link has been sent."
      );
    } catch (error) {
      setAuthError(error.message || "Something went wrong. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };


  const handleResetPassword = async (event) => {
    event.preventDefault();
    setAuthError("");
    setResetMessage("");

    const newPassword = event.currentTarget.newPassword.value;
    const confirmPassword = event.currentTarget.confirmPassword.value;

    if (newPassword !== confirmPassword) {
      setAuthError("Passwords do not match.");
      return;
    }

    if (newPassword.length < 12) {
      setAuthError("Password must be at least 12 characters.");
      return;
    }

    setAuthLoading(true);

    try {
      const response = await apiFetch("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          token: resetToken,
          new_password: newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not reset your password.");
      }

      setResetMessage("Password reset successfully. You can now sign in.");
      setResetToken("");
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
      setAuthMode("login");
      setAuthForm((previous) => ({ ...previous, password: "" }));
    } catch (error) {
      setAuthError(error.message || "Could not reset your password.");
    } finally {
      setAuthLoading(false);
    }
  };



  async function loadMedications() {
    setLoading(true);
    setError("");

    try {
      const response = await apiFetch("/medications");
      if (!response.ok) throw new Error("Could not load inventory.");
      setMedications(await response.json());
    } catch {
      setError(
        "Unable to load inventory. Please click Refresh to try again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!isAuthenticated) return;

    loadMedications();
    fetchMovements();
  }, [isAuthenticated]);

  function handleEditMedication(med) {
    setEditingId(med.id);
    setShowAddForm(true);
    setFormError("");
    setFormSuccess("");
    setInvalidFields([]);

    setFormData({
      name: med.name ?? "",
      manufacturer: med.manufacturer ?? "",
      strength: med.strength ?? "",
      dosage_form: med.dosage_form ?? "",
      ndc: med.ndc ?? "",

      package_size: String(med.package_size ?? 1),
      package_count:
        med.package_size > 0
          ? String(Math.floor(Number(med.quantity ?? 0) / Number(med.package_size)))
          : String(Math.floor(Number(med.quantity ?? 0))),
      quantity: String(med.quantity ?? 0),

      reorder_level: String(med.reorder_level ?? 10),

      package_price:
        med.package_price != null
          ? String(med.package_price)
          : med.unit_price != null
            ? String(Number(med.unit_price) * Number(med.package_size ?? 1))
            : "",
      unit_price:
        med.unit_price == null ? "" : String(med.unit_price),

      expiration_date: med.expiration_date ?? "",
      supplier: med.supplier ?? "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }


  async function handleDeleteMedication(med) {
    if (isDemo) {
      window.alert(
        "Demo Mode — Changes are disabled. Create an account to delete medications."
      );
      return;
    }
    const confirmed = window.confirm(
      `Are you sure you want to delete ${med.name}? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      const response = await apiFetch(
       `/medications/${med.id}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Could not delete medication.");
      }

      await loadMedications();
    } catch (err) {
      window.alert(err.message || "Unable to delete medication.");
    }
  }


  function handleFormChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      };

      if (
        editingId === null &&
        (name === "package_size" || name === "package_count")
      ) {
        const packageSize = Number(updated.package_size);
        const packageCount = Number(updated.package_count);

        updated.quantity =
          updated.package_size !== "" &&
          updated.package_count !== "" &&
          packageSize > 0 &&
          packageCount > 0
            ? String(packageSize * packageCount)
            : "";
      }

      return updated;
    });
  }

  
  async function handleAddMedication(event) {
    event.preventDefault();

    const requiredFields = [
      ["name", "Medication name"],
      ["strength", "Strength"],
      ["dosage_form", "Dosage form"],
      ["ndc", "NDC"],
      ["package_size", "Pills per bottle"],
      ["reorder_level", "Reorder level"],
    ];

    if (editingId === null) {
      requiredFields.push(["package_count", "Number of bottles"]);
    }

    const missingFields = requiredFields
      .filter(([field]) => !String(formData[field] ?? "").trim())
      .map(([, label]) => label);

    if (missingFields.length > 0) {
      const emptyFieldNames = requiredFields
        .filter(([field]) => !String(formData[field] ?? "").trim())
        .map(([field]) => field);

      setInvalidFields(emptyFieldNames);
      setFormError("");
      setFormSuccess("");
      return;
    }

      const invalidNumberFields = [
        "package_size",
        ...(editingId === null ? ["package_count"] : []),
        "reorder_level",
      ].filter((field) => {
        const value = Number(formData[field]);

        if (!Number.isFinite(value)) return true;

        if (field === "package_size" || field === "package_count") {
          return !Number.isInteger(value) || value <= 0;
        }

        return value < 0;
      });

      if (
        formData.package_price !== "" &&
        (!Number.isFinite(Number(formData.package_price)) ||
          Number(formData.package_price) < 0)
      ) {
        setFormError("Price per bottle must be a valid, non-negative number.");
        return;
      }

      if (invalidNumberFields.length > 0) {
        setInvalidFields(invalidNumberFields);
        setFormError("");
        setFormSuccess("");
        return;
      }

      setInvalidFields([]);

      if (isDemo) {
        setFormError(
          "Demo Mode — Changes are disabled. Create an account to add or edit medications."
        );
        return;
      }

    setSaving(true);
    setFormError("");
    setFormSuccess("");

    
    const packageSize = Number(formData.package_size);
    const packageCount = Number(formData.package_count);

    const payload = {
      name: formData.name.trim(),
      manufacturer: formData.manufacturer.trim() || null,
      strength: formData.strength.trim(),
      dosage_form: formData.dosage_form,
      ndc: formData.ndc.trim() || null,

      quantity:
        editingId !== null
          ? Number(formData.quantity)
          : packageSize * packageCount,
      package_size: packageSize,
      package_price:
        formData.package_price === ""
          ? null
          : Number(formData.package_price),
      reorder_level: Number(formData.reorder_level),

      unit_price:
        formData.package_price === ""
          ? null
          : Number(
              (
                Number(formData.package_price) / packageSize
              ).toFixed(4)
            ),

      expiration_date: formData.expiration_date || null,
      supplier: formData.supplier.trim() || null,
    };


    try {
      const isEditing = editingId !== null;

      const response = await apiFetch(
        isEditing ? `/medications/${editingId}` : "/medications",
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(
          typeof result.detail === "string"
            ? result.detail
            : "Could not save medication. Check the information and try again."
        );
      }

      await response.json();
      await loadMedications();

      setFormData({ ...emptyForm });
      setEditingId(null);
      setFormSuccess("");
      setFormError("");
      setShowAddForm(false);

    } catch (err) {
      setFormError(err.message || "Unable to save medication.");
    } finally {
      setSaving(false);
    }
  }


  const filtered = medications.filter((med) => {
    const matchesSearch = [
      med.name,
      med.manufacturer,
      med.ndc,
      med.supplier,
    ].some((value) =>
      value?.toLowerCase().includes(search.toLowerCase())
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = med.expiration_date
      ? new Date(`${med.expiration_date}T00:00:00`)
      : null;

    const daysUntilExpiry = expiry
      ? (expiry - today) / (1000 * 60 * 60 * 24)
      : null;

    const isLowStock = med.quantity <= med.reorder_level;
    const isExpired = daysUntilExpiry !== null && daysUntilExpiry < 0;
    const isExpiringSoon =
      daysUntilExpiry !== null &&
      daysUntilExpiry >= 0 &&
      daysUntilExpiry <= 90;

    const matchesFilter =
      activeFilter === "all" ||
      (activeFilter === "low" && isLowStock) ||
      (activeFilter === "expiring" && isExpiringSoon) ||
      (activeFilter === "expired" && isExpired);

    return matchesSearch && matchesFilter;
  });

  const lowStock = medications.filter(
    (med) => med.quantity <= med.reorder_level
  ).length;

  const expiringSoon = medications.filter((med) => {
    if (!med.expiration_date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(`${med.expiration_date}T00:00:00`);
    const days = (expiry - today) / (1000 * 60 * 60 * 24);
    return days >= 0 && days <= 90;
  }).length;

  
  const money = (value) =>
    value == null || value === ""
      ? "—"
      : Number(value).toLocaleString("en-US", {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });


  const totalInventoryValue = medications.reduce(
    (total, med) =>
      total + (Number(med.quantity) * Number(med.unit_price ?? 0)),
    0
  );

  const matchInvoiceMedications = async (medications) => {
    setInvoiceMatchLoading(true);
    setInvoiceMatchError("");
    setInvoiceMatches([]);

    try {
      const response = await apiFetch("/invoices/match", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ medications }),
      });

      if (!response.ok) {
        throw new Error("Could not match medications to inventory.");
      }

      const data = await response.json();
      setInvoiceMatches(data.matches ?? []);
    } catch (error) {
      setInvoiceMatchError(error.message);
    } finally {
      setInvoiceMatchLoading(false);
    }
  };

  const fetchMovements = async () => {
    try {
      const response = await apiFetch("/stock-movements");

      if (!response.ok) {
        throw new Error("Could not load stock movement history.");
      }

      const data = await response.json();
      setMovements(data);
    } catch (error) {
      console.error("Error loading stock movements:", error);
    }
  };

  const handleStockSubmit = async (e) => {
    e.preventDefault();
    
    const requiredStockFields = [
      "medication_id",
      "movement_type",
      "quantity",
    ];

    const missingStockFields = requiredStockFields.filter(
      (field) => !String(stockForm[field] ?? "").trim()
    );

    if (missingStockFields.length > 0) {
      setInvalidStockFields(missingStockFields);
      setStockError("");
      setStockSuccess("");
      return;
    }

    if (
      stockForm.movement_type === "received" &&
      stockForm.bottle_count !== ""
    ) {
      const bottleCount = Number(stockForm.bottle_count);

      const selectedMedication = medications.find(
        (med) => String(med.id) === String(stockForm.medication_id)
      );

      const packageSize = Number(selectedMedication?.package_size);
      if (
        selectedMedication?.package_size == null ||
        selectedMedication.package_size === ""
      ) {
        setStockError(
          "This medication doesn't have a package size. Edit the medication to enter pills per bottle, or clear Number of bottles and enter individual pills instead."
        );
        return;
      }

      if (!Number.isInteger(bottleCount) || bottleCount <= 0) {
        setStockError("Please enter a valid number of bottles.");
        return;
      }

      if (!Number.isInteger(packageSize) || packageSize <= 0) {
        setStockError(
          "This medication needs a valid package size before receiving bottles. Edit the medication or enter the quantity in individual pills."
        );
        return;
      }

      if (Number(stockForm.quantity) !== bottleCount * packageSize) {
        setStockError("The calculated pill quantity is incorrect. Please re-enter the number of bottles.");
        return;
      }
    }

    const quantity = Number(stockForm.quantity);

    const invalidQuantity =
      !Number.isFinite(quantity) ||
      (stockForm.movement_type === "adjustment"
        ? quantity < 0
        : quantity <= 0);

    if (invalidQuantity) {
      setInvalidStockFields(["quantity"]);
      setStockError("");
      setStockSuccess("");
      return;
    }

    setInvalidStockFields([]);

    if (isDemo) {
      setStockError(
        "Demo Mode — Changes are disabled. Create an account to record stock movements."
      );
      return;
    }

    setStockError("");
    setStockSuccess("");
    setStockLoading(true);

    try {
      const response = await apiFetch("/stock-movements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          medication_id: Number(stockForm.medication_id),
          movement_type: stockForm.movement_type,
          quantity: Number(stockForm.quantity),
          reason: stockForm.reason.trim() || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Could not record stock movement."
        );
      }

      setStockForm({
        medication_id: "",
        movement_type: "received",
        quantity: "",
        bottle_count: "",
        reason: "",
      });

      setStockError("");
      setStockSuccess("");
      setShowStockForm(false);

      await Promise.all([
        loadMedications(),
        fetchMovements(),
      ]);

    } catch (error) {
      setStockError(error.message);
    } finally {
      setStockLoading(false);
    }
  };

  
  if (!isAuthenticated) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-logo">M</div>
          <h1>MedStock</h1>
          <p>Pharmacy inventory management</p>

          <h2>
            {resetToken
              ? "Choose a new password"
              : authMode === "login"
                ? "Welcome back"
                : authMode === "register"
                  ? "Create your account"
                  : "Reset your password"}
          </h2>

          {resetToken ? (
            <form onSubmit={handleResetPassword}>
              <p>Enter and confirm your new password.</p>

              <label>
                New password
                <input
                  type="password"
                  name="newPassword"
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="At least 12 characters"
                />
              </label>

              <label>
                Confirm new password
                <input
                  type="password"
                  name="confirmPassword"
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                />
              </label>

              {authError && <div className="auth-error">{authError}</div>}

              <button type="submit" disabled={authLoading}>
                {authLoading ? "Updating..." : "Reset password"}
              </button>
            </form>
          ) : authMode === "forgot" ? (
            <form onSubmit={handleForgotPassword}>
              <p>Enter your email and we'll send you a reset link.</p>

              <label>
                Email
                <input
                  type="email"
                  required
                  value={authForm.email}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, email: e.target.value })
                  }
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </label>

              {authError && <div className="auth-error">{authError}</div>}
              {resetMessage && <div className="auth-success">{resetMessage}</div>}

              <button type="submit" disabled={authLoading}>
                {authLoading ? "Sending..." : "Send reset link"}
              </button>

              <div className="auth-switch">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                    setResetMessage("");
                  }}
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          ) : (
            <>
              <form onSubmit={handleAuthSubmit}>
                {authMode === "register" && (
                  <label>
                    Pharmacy name
                    <input
                      required
                      value={authForm.store_name}
                      onChange={(e) =>
                        setAuthForm({
                          ...authForm,
                          store_name: e.target.value,
                        })
                      }
                      placeholder="Your pharmacy name"
                    />
                  </label>
                )}

                <label>
                  Email
                  <input
                    type="email"
                    required
                    value={authForm.email}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, email: e.target.value })
                    }
                    autoComplete="email"
                    placeholder="you@example.com"
                  />
                </label>

                <label>
                  Password
                  <input
                    type="password"
                    required
                    minLength={authMode === "register" ? 12 : undefined}
                    value={authForm.password}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, password: e.target.value })
                    }
                    autoComplete={
                      authMode === "register" ? "new-password" : "current-password"
                    }
                    placeholder={
                      authMode === "register"
                        ? "At least 12 characters"
                        : "Enter your password"
                    }
                  />
                </label>

                {authMode === "login" && (
                  <button
                    type="button"
                    className="forgot-password-link"
                    onClick={() => {
                      setAuthMode("forgot");
                      setAuthError("");
                      setResetMessage("");
                    }}
                  >
                    Forgot password?
                  </button>
                )}

                {authError && <div className="auth-error">{authError}</div>}

                <button type="submit" disabled={authLoading}>
                  {authLoading
                    ? "Please wait..."
                    : authMode === "login"
                      ? "Sign In"
                      : "Create Account"}
                </button>
              </form>

              {authMode === "login" && (
                <>
                  <button
                    type="button"
                    className="demo-button"
                    onClick={handleDemoLogin}
                    disabled={authLoading}
                  >
                    {authLoading
                      ? "Connecting to server..."
                      : "Try Demo — No Login Required"}
                  </button>

                  <p className="demo-loading-note">
                    Explore MedStock with sample pharmacy data.
                    The initial connection may take a minute or longer.
                  </p>
                </>
              )}

              <div className="auth-switch">
                {authMode === "login"
                  ? "Don't have an account?"
                  : "Already have an account?"}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === "login" ? "register" : "login");
                    setAuthError("");
                    setResetMessage("");
                  }}
                >
                  {authMode === "login" ? "Register" : "Sign In"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }


  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Pill size={23} /></div>
          <div>
            <strong>MedStock</strong>
            <span>INVENTORY SYSTEM</span>
          </div>
        </div>

        <p className="nav-label">WORKSPACE</p>
        <div
          className={`nav-item ${activePage === "medications" ? "active" : ""}`}
          onClick={() => setActivePage("medications")}
          role="button"
          tabIndex={0}
        >
          <Boxes size={18} /> Inventory
        </div>

        <div className="subnav">
          <button
            type="button"
            className={`subnav-item ${activePage === "medications" ? "selected" : ""}`}
            onClick={() => setActivePage("medications")}
          >
            <Pill size={16} />
            Medications
          </button>

          <button
            type="button"
            className={`subnav-item ${activePage === "history" ? "selected" : ""}`}
            onClick={() => {
              setActivePage("history");
              fetchMovements();
            }}
          >
            <Activity size={16} />
            Stock History
          </button>

          <button
            type="button"
            className={`subnav-item ${activePage === "invoices" ? "selected" : ""}`}
            onClick={() => setActivePage("invoices")}
          >
            <FileText size={16} />
            Invoices
          </button>
        </div>

        <button
          type="button"
          className="logout-button"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          <span>Log Out</span>
        </button>

        <div className="sidebar-footer">
          PHARMACY INVENTORY<br />MANAGEMENT
        </div>
      </aside>

      <main className="main-content">
        {isDemo && (
          <div className="demo-banner">
            <strong>Demo Mode — Read Only</strong>
            <span>
              You're exploring sample pharmacy inventory.
              Changes are disabled in this demo.
            </span>
          </div>
        )}

        <header className="topbar">
          <div>
            <span className="eyebrow">WORKSPACE / INVENTORY</span>
            <h1>Inventory overview</h1>
            <p>Monitor stock levels and keep your inventory organized.</p>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="refresh-button"
              onClick={loadMedications}
              disabled={loading}
            >
              <RefreshCw size={16} /> Refresh
            </button>

            {!isDemo && (
              <>
                <button
                  type="button"
                  className="refresh-button"
                  onClick={() => {
                    setStockForm({
                      medication_id: "",
                      movement_type: "received",
                      quantity: "",
                      bottle_count: "",
                      reason: "",
                    });
                    setStockError("");
                    setStockSuccess("");
                    setInvalidStockFields([]);
                    setShowStockForm(true);
                  }}
                >
                  <Plus size={17} /> Record stock
                </button>

                <button
                  type="button"
                  className="add-button"
                  onClick={() => {
                    setEditingId(null);
                    setFormData({ ...emptyForm });
                    setFormError("");
                    setFormSuccess("");
                    setInvalidFields([]);
                    setShowAddForm(true);
                  }}
                >
                  <Plus size={17} /> Add medication
                </button>
              </>
            )}
          </div>
        </header>
        
        
      
        {/* ADD / EDIT MEDICATION POPUP */}
        {showAddForm && (
          <div
            className="modal-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowAddForm(false);
                setEditingId(null);
                setFormData({ ...emptyForm });
                setFormError("");
                setFormSuccess("");
              }
            }}
          >
            <section
              className="modal-content"
              role="dialog"
              aria-modal="true"
              aria-labelledby="medication-modal-title"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <h2 id="medication-modal-title">
                    {editingId !== null ? "Edit medication" : "Add medication"}
                  </h2>
                  <p>
                    {editingId !== null
                      ? "Update the medication details below."
                      : "Enter the details for a new inventory record."}
                  </p>
                </div>

                <button
                  type="button"
                  className="modal-close"
                  aria-label="Close medication form"
                  onClick={() => {
                    setShowAddForm(false);
                    setEditingId(null);
                    setFormData({ ...emptyForm });
                    setFormError("");
                    setFormSuccess("");
                  }}
                >
                  <X size={19} />
                </button>
              </div>

              <form
                onSubmit={handleAddMedication}
                className="medication-form"
                noValidate
              >
                <label>
                  Medication name *
                  <input
                    name="name"
                    value={formData.name}
                    onChange={(event) => {
                      setFormData((previous) => ({
                        ...previous,
                        name: event.target.value.toUpperCase(),
                      }));

                      setInvalidFields((previous) =>
                        previous.filter((field) => field !== "name")
                      );
                    }}
                    onFocus={() => {
                      setInvalidFields((previous) =>
                        previous.filter((field) => field !== "name")
                      );
                    }}
                    required
                    maxLength={150}
                    placeholder="e.g. AMOXICILLIN"
                  />
                  {invalidFields.includes("name") && (
                    <span className="field-tooltip" role="alert">
                      <AlertTriangle size={15} />
                      Please fill out this field.
                    </span>
                  )}
                </label>

                <label>
                  Manufacturer
                  <input
                    name="manufacturer"
                    value={formData.manufacturer}
                    onChange={(event) => {
                      setFormData((previous) => ({
                        ...previous,
                        manufacturer: event.target.value.toUpperCase(),
                      }));
                    }}
                    maxLength={100}
                    placeholder="e.g. TEVA, ASCEND, GRANULES"
                  />
                </label>

                <label>
                  Strength *
                  <input
                    name="strength"
                    value={formData.strength}
                    onChange={(event) => {
                      setFormData((previous) => ({
                        ...previous,
                        strength: event.target.value.toUpperCase(),
                      }));

                      setInvalidFields((previous) =>
                        previous.filter((field) => field !== "strength")
                      );
                    }}
                    onFocus={() => {
                      setInvalidFields((previous) =>
                        previous.filter((field) => field !== "strength")
                      );
                    }}
                    required
                    maxLength={50}
                    placeholder="e.g. 500 MG"
                  />
                  {invalidFields.includes("strength") && (
                    <span className="field-tooltip" role="alert">
                      <AlertTriangle size={15} />
                      Please fill out this field.
                    </span>
                  )}
                </label>

                <label>
                  Dosage form *
                  <select
                    name="dosage_form"
                    value={formData.dosage_form}
                    onChange={(event) => {
                      handleFormChange(event);

                      setInvalidFields((previous) =>
                        previous.filter((field) => field !== "dosage_form")
                      );
                    }}
                    onFocus={() => {
                      setInvalidFields((previous) =>
                        previous.filter((field) => field !== "dosage_form")
                      );
                    }}
                    required
                  >
                    <option value="">Select dosage form</option>
                    <option value="Tablet">TABLET</option>
                    <option value="Capsule">CAPSULE</option>
                    <option value="Oral solution">ORAL SOLUTION</option>
                    <option value="Suspension">SUSPENSION</option>
                    <option value="Cream">CREAM</option>
                    <option value="Ointment">OINTMENT</option>
                    <option value="Gel">GEL</option>
                    <option value="Lotion">LOTION</option>
                    <option value="Drops">DROPS</option>
                    <option value="Inhaler">INHALER</option>
                    <option value="Injection">INJECTION</option>
                    <option value="Patch">PATCH</option>
                    <option value="Suppository">SUPPOSITORY</option>
                    <option value="Powder">POWDER</option>
                    <option value="Other">OTHER</option>
                  </select>
                  {invalidFields.includes("dosage_form") && (
                    <span className="field-tooltip" role="alert">
                      <AlertTriangle size={15} />
                      Please select a dosage form.
                    </span>
                  )}
                </label>

                <label>
                  NDC *
                  <input
                    name="ndc"
                    value={formData.ndc}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, "").slice(0, 11);

                      let formatted = digits;
                      if (digits.length > 5) {
                        formatted = `${digits.slice(0, 5)}-${digits.slice(5)}`;
                      }
                      if (digits.length > 9) {
                        formatted = `${digits.slice(0, 5)}-${digits.slice(5, 9)}-${digits.slice(9)}`;
                      }

                      setFormData((previous) => ({
                        ...previous,
                        ndc: formatted,
                      }));
                      setInvalidFields((previous) =>
                        previous.filter((field) => field !== "ndc")
                      );
                    }}

                    onFocus={() => {
                      setInvalidFields((previous) =>
                        previous.filter((field) => field !== "ndc")
                      );
                    }}

                    placeholder="12345-6789-01"
                    maxLength={13}
                    pattern="[0-9]{5}-[0-9]{4}-[0-9]{2}"
                    title="Enter NDC in the format 12345-6789-01"
                    required
                  />
                  {invalidFields.includes("ndc") && (
                    <span className="field-tooltip" role="alert">
                      <AlertTriangle size={15} />
                      Please fill out this field.
                    </span>
                  )}
                </label>

                <label>
                  Package Size *
                  <input
                    type="number"
                    name="package_size"
                    value={formData.package_size}
                    onChange={handleFormChange}
                    min="1"
                    step="1"
                    placeholder="e.g. 100"
                    required
                  />
                </label>

                {editingId === null && (
                  <label>
                    Number of bottles *
                    <input
                      type="number"
                      name="package_count"
                      value={formData.package_count}
                      onChange={handleFormChange}
                      min="1"
                      step="1"
                      placeholder="e.g. 2"
                      required
                    />
                  </label>
                )}


                <div
                  className="calculated-quantity"
                  style={{
                    gridColumn: "1 / -1",
                    fontSize: "13px",
                    textAlign: "left",
                    marginTop: "-8px",
                    marginBottom: "4px",
                  }}
                >
                  <span style={{ fontWeight: 500 }}>
                    {editingId !== null
                      ? "Current stock: "
                      : "Total quantity: "}
                  </span>
                  <strong>
                    {formData.quantity !== ""
                      ? `${Number(formData.quantity).toLocaleString()} pills`
                      : "—"}
                  </strong>
                </div>

                <label>
                  Reorder level *
                  <input
                    type="number"
                    name="reorder_level"
                    value={formData.reorder_level}
                    onChange={handleFormChange}
                    onFocus={() => {
                      setInvalidFields((previous) =>
                        previous.filter((field) => field !== "reorder_level")
                      );
                    }}
                    min="0"
                    step="1"
                    required
                  />

                  {invalidFields.includes("reorder_level") && (
                    <span className="field-tooltip" role="alert">
                      <AlertTriangle size={15} />
                      {!String(formData.reorder_level).trim()
                        ? "Please fill out this field."
                        : "Enter a number of 0 or more."}
                    </span>
                  )}
                </label>
   
                <label>
                  Price ($)
                  <input
                    type="number"
                    name="package_price"
                    value={formData.package_price}
                    onChange={handleFormChange}
                    min="0"
                    step="0.01"
                    placeholder="e.g. 25.00"
                  />
                </label>

                <label>
                  Expiration date
                  <input
                    type="date"
                    name="expiration_date"
                    value={formData.expiration_date}
                    onChange={handleFormChange}
                  />
                </label>

                <label className="full-width-field">
                  Supplier
                  <input
                    name="supplier"
                    value={formData.supplier}
                    onChange={handleFormChange}
                    maxLength={150}
                    placeholder="Optional"
                  />
                </label>

                {formError && (
                  <p className="form-message form-error">{formError}</p>
                )}

                <div className="form-actions">
                  <button
                    type="button"
                    className="refresh-button"
                    onClick={() => {
                      setShowAddForm(false);
                      setEditingId(null);
                      setFormData({ ...emptyForm });
                      setFormError("");
                      setFormSuccess("");
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="add-button"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingId !== null
                        ? "Save changes"
                        : "Save medication"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* RECORD STOCK POPUP */}
        {showStockForm && (
          <div
            className="modal-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowStockForm(false);
                setStockError("");
                setStockSuccess("");
              }
            }}
          >
            <section
              className="modal-content modal-stock"
              role="dialog"
              aria-modal="true"
              aria-labelledby="stock-modal-title"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <h2 id="stock-modal-title">Record stock movement</h2>
                  <p>Record a delivery, removal, or stock correction.</p>
                </div>

                <button
                  type="button"
                  className="modal-close"
                  aria-label="Close stock form"
                  onClick={() => {
                    setShowStockForm(false);
                    setStockError("");
                    setStockSuccess("");
                  }}
                >
                  <X size={19} />
                </button>
              </div>

              <form
                onSubmit={handleStockSubmit}
                className="medication-form"
                noValidate
              >
                <label>
                  Medication *
                  <select
                    value={stockForm.medication_id}
                    onChange={(event) => {
                      const selectedMedication = medications.find(
                        (med) => String(med.id) === event.target.value
                      );

                      setStockForm((previous) => {
                        const bottleCount = Number(previous.bottle_count);
                        const packageSize = Number(selectedMedication?.package_size);

                        return {
                          ...previous,
                          medication_id: event.target.value,
                          quantity:
                            previous.movement_type === "received" &&
                            previous.bottle_count !== "" &&
                            Number.isInteger(bottleCount) &&
                            bottleCount > 0 &&
                            Number.isInteger(packageSize) &&
                            packageSize > 0
                              ? String(bottleCount * packageSize)
                              : "",
                        };
                      });

                      setInvalidStockFields((previous) =>
                        previous.filter((field) => field !== "medication_id")
                      );
                    }}
                    onFocus={() => {
                      setInvalidStockFields((previous) =>
                        previous.filter((field) => field !== "medication_id")
                      );
                    }}
                    required
                  >
                    <option value="">Select a medication</option>
                    {medications.map((med) => (
                      <option key={med.id} value={med.id}>
                        {med.name}
                        {med.manufacturer ? ` — ${med.manufacturer}` : ""}
                        {med.ndc ? ` — NDC: ${med.ndc}` : ""}
                        {` (Stock: ${med.quantity})`}
                      </option>
                    ))}
                    </select>

                    {invalidStockFields.includes("medication_id") && (
                      <span className="field-tooltip" role="alert">
                        <AlertTriangle size={15} />
                        Please select a medication.
                      </span>
                    )}
                </label>

                <label>
                  Movement type *
                  <select
                    value={stockForm.movement_type}
                    onChange={(event) => {
                      setStockForm((previous) => ({
                        ...previous,
                        movement_type: event.target.value,
                        bottle_count: "",
                        quantity: "",
                      }));

                      setInvalidStockFields([]);
                    }}
                    required
                  >
                    <option value="received">Receive stock</option>
                    <option value="removed">Remove stock</option>
                    <option value="adjustment">Adjust to actual quantity</option>
                  </select>
                </label>

                {stockForm.movement_type === "received" && (
                  <label>
                    Number of bottles
                    <input
                      type="number"
                      min="1"
                      step="1"
                      placeholder="e.g. 3"
                      value={stockForm.bottle_count}
                      onChange={(event) => {
                        const bottleCount = event.target.value;

                        const selectedMedication = medications.find(
                          (med) => String(med.id) === String(stockForm.medication_id)
                        );

                        const packageSize = Number(selectedMedication?.package_size);

                        setStockForm((previous) => ({
                          ...previous,
                          bottle_count: bottleCount,
                          quantity:
                            bottleCount !== "" &&
                            Number.isInteger(Number(bottleCount)) &&
                            Number(bottleCount) > 0 &&
                            Number.isInteger(packageSize) &&
                            packageSize > 0
                              ? String(Number(bottleCount) * packageSize)
                              : "",
                        }));

                        setStockError("");

                        setInvalidStockFields((previous) =>
                          previous.filter((field) => field !== "quantity")
                        );
                      }}
                    />
                  </label>
                )}

                <label>
                  {stockForm.movement_type === "adjustment"
                    ? "New total quantity *"
                    : "Quantity *"}
                  <input
                    type="number"
                    min={stockForm.movement_type === "adjustment" ? "0" : "0.01"}
                    step="any"
                    value={stockForm.quantity}
                    readOnly={
                      stockForm.movement_type === "received" &&
                      stockForm.bottle_count !== ""
                    }
                    onChange={(event) => {
                      setStockForm((previous) => ({
                        ...previous,
                        quantity: event.target.value,
                      }));

                      setInvalidStockFields((previous) =>
                        previous.filter((field) => field !== "quantity")
                      );
                    }}
                    onFocus={() => {
                      setInvalidStockFields((previous) =>
                        previous.filter((field) => field !== "quantity")
                      );
                    }}
                    required
                  />
                  {invalidStockFields.includes("quantity") && (
                    <span className="field-tooltip" role="alert">
                      <AlertTriangle size={15} />
                      {!String(stockForm.quantity).trim()
                        ? "Please fill out this field."
                        : stockForm.movement_type === "adjustment"
                          ? "Enter a number of 0 or more."
                          : "Enter a number greater than 0."}
                    </span>
                  )}
                </label>

                <label>
                  Reason
                  <input
                    type="text"
                    maxLength={255}
                    placeholder="e.g. Delivery"
                    value={stockForm.reason}
                    onChange={(event) =>
                      setStockForm((previous) => ({
                        ...previous,
                        reason: event.target.value,
                      }))
                    }
                  />
                </label>

                {stockError && (
                  <p className="form-message form-error">{stockError}</p>
                )}

                <div className="form-actions">
                  <button
                    type="button"
                    className="refresh-button"
                    onClick={() => {
                      setShowStockForm(false);
                      setStockError("");
                      setStockSuccess("");
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="add-button"
                    disabled={stockLoading || medications.length === 0}
                  >
                    {stockLoading ? "Recording..." : "Save stock movement"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {activePage === "medications" && (
        <>

          <section className="stats-grid">
            <button
              type="button"
              className={`stat-card ${activeFilter === "all" ? "selected" : ""}`}
              onClick={() => setActiveFilter("all")}
              aria-pressed={activeFilter === "all"}
            >
              <div className="stat-top">
                <span>Total medications</span>
                <Package />
              </div>
              <strong>{medications.length}</strong>
              <small>Inventory records · Click to show all</small>
            </button>

            <button
              type="button"
              className={`stat-card ${activeFilter === "all" ? "" : ""}`}
              onClick={() => setActiveFilter("all")}
            >
              <div className="stat-top">
                <span>Units in stock</span>
                <Boxes />
              </div>
              <strong>
                {medications.reduce((sum, med) => sum + med.quantity, 0).toLocaleString()}
              </strong>
              <small>Across all records</small>
            </button>

            <button
              type="button"
              className={`stat-card ${activeFilter === "low" ? "selected" : ""}`}
              onClick={() => setActiveFilter(activeFilter === "low" ? "all" : "low")}
              aria-pressed={activeFilter === "low"}
            >
              <div className="stat-top">
                <span>Low stock</span>
                <AlertTriangle />
              </div>
              <strong>{lowStock}</strong>
              <small>Click to filter inventory</small>
            </button>

            <button
              type="button"
              className={`stat-card ${activeFilter === "expiring" ? "selected" : ""}`}
              onClick={() =>
                setActiveFilter(activeFilter === "expiring" ? "all" : "expiring")
              }
              aria-pressed={activeFilter === "expiring"}
            >
              <div className="stat-top">
                <span>Expiring soon</span>
                <Activity />
              </div>
              <strong>{expiringSoon}</strong>
              <small>Within the next 90 days</small>
            </button>

            <button
              type="button"
              className="stat-card"
              style={{ cursor: "default" }}
            >
              <div className="stat-top">
                <span>Total inventory value</span>
                <Package />
              </div>
              <strong>
                {totalInventoryValue.toLocaleString("en-US", {
                  style: "currency",
                  currency: "USD",
                })}
              </strong>
              <small>Based on recorded unit prices</small>
            </button>

          </section>


        <section className="inventory-panel">
          <div className="panel-heading">
            <div>
              <h2>Medication inventory</h2>
              <p>Search and review your current stock.</p>
            </div>
            <span className="record-count">{filtered.length} records</span>
          </div>

          <div className="toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                placeholder="Search medication, manufacturer, NDC, or supplier..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}

          {loading ? (
            <div className="empty-state">Loading inventory...</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Medication</th>
                    <th>Manufacturer</th>
                    <th>NDC</th>
                    <th>In stock</th>
                    <th>Reorder at</th>
                    <th>Unit price</th>
                    <th>Expiration</th>
                    <th>Status</th>
                    {!isDemo && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((med) => {
                    const low = med.quantity <= med.reorder_level;
                    const expired = med.expiration_date &&
                      new Date(`${med.expiration_date}T00:00:00`) <
                      new Date(new Date().toDateString());

                    return (
                      <tr key={med.id}>
                        <td>
                          <div className="med-name">
                            <span className="med-icon"><Pill size={16} /></span>
                            <div className="med-info">
                              <strong>{med.name}</strong>

                              <span className="med-details">
                                {[med.strength, med.dosage_form]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="muted">{med.manufacturer || "—"}</td>
                        <td className="muted">{med.ndc || "—"}</td>
                        <td><strong>{med.quantity}</strong></td>
                        <td>{med.reorder_level}</td>
                        <td>{money(med.unit_price)}</td>
                        <td>{med.expiration_date || "—"}</td>
                        <td>
                          {expired
                            ? <span className="status expired">Expired</span>
                            : low
                              ? <span className="status low">Low stock</span>
                              : <span className="status good">In stock</span>}
                        </td>
                        {!isDemo && (
                          <td>
                            <div className="row-actions">
                              <button
                                type="button"
                                className="edit-button"
                                onClick={() => handleEditMedication(med)}
                              >
                                <Pencil size={14} />
                                Edit
                              </button>

                              <button
                                type="button"
                                className="delete-button"
                                onClick={() => handleDeleteMedication(med)}
                                aria-label={`Delete ${med.name}`}
                                title="Delete medication"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={isDemo ? 8 : 9} className="empty-state">
                        No matching medications found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        </>
        )}


        {/* INVOICES PAGE */}
        {activePage === "invoices" && isDemo && (
          <section className="inventory-panel">
            <div className="panel-heading">
              <div>
                <h2>Invoices</h2>
                <p>AI-powered invoice processing</p>
              </div>
            </div>

            <div className="invoice-upload-section">
              <FileText size={40} />
              <h3>Automated invoice processing</h3>

              <p>
                Upload wholesaler invoices to automatically extract
                medication names, NDCs, quantities, and prices.
                Review extracted information and match medications
                to existing inventory.
              </p>

              <p>
                Invoice processing is disabled in demo mode.
                Create an account to access this feature.
              </p>
            </div>
          </section>
        )}

        {activePage === "invoices" && !isDemo && (
          <section className="inventory-panel">
            <div className="panel-heading">
              <div>
                <h2>Invoices</h2>
                <p>
                  Upload wholesaler invoices to automatically record
                  medications received.
                </p>
              </div>
            </div>

            <div
              className={`invoice-upload-section ${
                invoiceData ? "invoice-upload-processed" : ""
              }`}
            >
              {!invoiceData && (
                <>
                  <FileText size={40} />

                  <h3>Upload an invoice</h3>

                  <p>
                    Upload a PDF or image of your wholesaler invoice.
                    MedStock will extract the medications, quantities,
                    and prices for your review.
                  </p>
                </>
              )}

              {!invoiceFile && (
                <label className="add-button" style={{ cursor: "pointer" }}>
                  <Plus size={17} />
                  Upload Invoice

                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                    style={{ display: "none" }}
                    onChange={(event) => {
                      const file = event.target.files?.[0];

                      if (!file) return;

                      const allowedTypes = [
                        "application/pdf",
                        "image/png",
                        "image/jpeg",
                      ];

                      const maxSize = 10 * 1024 * 1024; // 10 MB

                      if (!allowedTypes.includes(file.type)) {
                        alert("Please upload a PDF, PNG, JPG, or JPEG file.");
                        event.target.value = "";
                        return;
                      }

                      if (file.size > maxSize) {
                        alert("Invoice files must be 10 MB or smaller.");
                        event.target.value = "";
                        return;
                      }

                      setInvoiceFile(file);
                      event.target.value = "";
                    }}
                  />
                </label>
              )}
              
              {invoiceFile && (
                <div className="selected-invoice">
                  <FileText size={20} />

                  <div>
                    <strong>Selected invoice</strong>
                    <p>{invoiceFile.name}</p>
                  </div>

                  <button
                    type="button"
                    className="modal-close"
                    aria-label="Remove selected invoice"
                    title="Remove invoice"
                    onClick={() => {
                      setInvoiceFile(null);
                      setInvoiceData(null);
                      setInvoiceError("");
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              {invoiceFile && !invoiceData && (
                <button
                  type="button"
                  className="add-button"
                  disabled={invoiceLoading}
                  onClick={async () => {
                    if (!invoiceFile) return;

                    const formData = new FormData();
                    formData.append("file", invoiceFile);

                    try {
                      setInvoiceLoading(true);
                      setInvoiceData(null);
                      setInvoiceError("");

                      const response = await apiFetch("/invoices/upload", {
                        method: "POST",
                        body: formData,
                      });

                      const data = await response.json();

                      if (!response.ok) {
                        throw new Error(
                          typeof data.detail === "string"
                            ? data.detail
                            : JSON.stringify(data.detail || "Could not upload invoice.")
                        );
                      }

                      setInvoiceData(data.extracted_data);
                      setInvoiceError("");

                      await matchInvoiceMedications(
                        data.extracted_data.medications ?? []
                      );
                    } catch (error) {
                      setInvoiceData(null);
                      setInvoiceError(error.message || "Failed to process invoice.");
                    } finally {
                      setInvoiceLoading(false);
                    }
                  }}
                >
                  <FileText size={17} />
                  {invoiceLoading ? "Processing..." : "Process Invoice"}
                </button>
              )}
            </div>

            {invoiceError && (
              <p style={{ color: "#dc2626", marginTop: 16 }}>
                {invoiceError}
              </p>
            )}

            {invoiceData && (
              <div className="card" style={{ marginTop: 24 }}>
                <div className="invoice-review-header">
                  <div className="invoice-review-title">
                    <div>
                      <h2>Review Extracted Invoice</h2>
                      <p>Verify the extracted details before updating inventory.</p>
                    </div>

                    <span className="invoice-document-badge">
                      {invoiceData.document_type || "Unknown document"}
                    </span>
                  </div>

                  <div className="invoice-info-grid">
                    <div className="invoice-info-card">
                      <span>SUPPLIER</span>

                      <input
                        type="text"
                        value={invoiceData.supplier ?? ""}
                        placeholder="Enter supplier name"
                        onChange={(event) => {
                          setInvoiceData((previous) => ({
                            ...previous,
                            supplier: event.target.value,
                          }));
                        }}
                        style={{
                          width: "100%",
                          padding: "8px",
                          border: "1px solid #dbe3ed",
                          borderRadius: "6px",
                          fontSize: "14px",
                          marginTop: "6px",
                        }}
                      />
                    </div>

                    <div className="invoice-info-card">
                      <span>INVOICE NUMBER (OPTIONAL)</span>

                      <input
                        type="text"
                        value={invoiceData.invoice_number ?? ""}
                        placeholder="Enter invoice number (optional)"
                        onChange={(event) => {
                          setInvoiceData((previous) => ({
                            ...previous,
                            invoice_number: event.target.value,
                          }));
                        }}
                        style={{
                          width: "100%",
                          padding: "8px",
                          border: "1px solid #dbe3ed",
                          borderRadius: "6px",
                          fontSize: "14px",
                          marginTop: "6px",
                        }}
                      />
                    </div>

                    <div className="invoice-info-card">
                      <span>INVOICE DATE</span>

                      <input
                        type="date"
                        value={invoiceData.invoice_date ?? ""}
                        onChange={(event) => {
                          setInvoiceData((previous) => ({
                            ...previous,
                            invoice_date: event.target.value,
                          }));
                        }}
                        style={{
                          width: "100%",
                          padding: "8px",
                          border: "1px solid #dbe3ed",
                          borderRadius: "6px",
                          fontSize: "14px",
                          marginTop: "6px",
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ overflowX: "auto", marginTop: 20 }}>
                  <table className="invoice-review-table">
                    <thead>
                      <tr>
                        <th>Medication</th>
                        <th>Manufacturer</th>
                        <th>NDC</th>
                        <th>Quantity</th>
                        <th>Package Size</th>
                        <th>Unit</th>
                        <th>Price/Package</th>
                        <th>Total Price</th>
                      </tr>
                    </thead>

                    <tbody>
                      {(invoiceData.medications || []).map((med, index) => (
                        <tr key={index}>
                          <td>
                            <input
                              type="text"
                              value={med.name}
                              onChange={(event) => {
                                const updatedMedications = [...invoiceData.medications];

                                updatedMedications[index] = {
                                  ...updatedMedications[index],
                                  name: event.target.value,
                                };

                                setInvoiceData({
                                  ...invoiceData,
                                  medications: updatedMedications,
                                });
                              }}
                              style={{
                                width: "100%",
                                minWidth: "200px",
                                padding: "8px",
                                border: "1px solid #dbe3ed",
                                borderRadius: "6px",
                                fontSize: "13px",
                                                            }}
                            />

                            {invoiceMatchLoading && (
                              <span className="invoice-match-warning">
                                Checking inventory...
                              </span>
                            )}

                            {!invoiceMatchLoading &&
                              invoiceMatches[index]?.match_status === "matched" && (
                                <div>
                                  <span className="invoice-match-success">
                                    ✓ Matched in inventory
                                  </span>

                                  <div
                                    style={{
                                      fontSize: "12px",
                                      color: "#64748b",
                                      marginTop: "5px",
                                    }}
                                  >
                                    <strong>
                                      {invoiceMatches[index].inventory_match?.name}
                                    </strong>

                                    <div>
                                      Manufacturer:{" "}
                                      {invoiceMatches[index].inventory_match?.manufacturer || "Unknown"}
                                    </div>

                                    <div>
                                      NDC: {invoiceMatches[index].inventory_match?.ndc || "Not available"}
                                    </div>
                                    {med.package_size !== null &&
                                      med.package_size !== undefined &&
                                      med.package_size !== "" &&
                                      invoiceMatches[index].inventory_match?.package_size != null &&
                                      Number.isFinite(Number(med.package_size)) &&
                                      Number(med.package_size) > 0 &&
                                      Number(med.package_size) !==
                                        Number(invoiceMatches[index].inventory_match.package_size) && (
                                        <div
                                          style={{
                                            marginTop: "6px",
                                            color: "#b45309",
                                            fontSize: "12px",
                                            fontWeight: 500,
                                          }}
                                        >
                                          ⚠ Package size mismatch — Invoice: {med.package_size},
                                          Inventory: {invoiceMatches[index].inventory_match.package_size}.
                                          Please verify before updating stock.
                                        </div>
                                      )}
                                    {med.manufacturer?.trim() &&
                                      invoiceMatches[index].inventory_match?.manufacturer?.trim() &&
                                      med.manufacturer.trim().toUpperCase() !==
                                        invoiceMatches[index].inventory_match.manufacturer.trim().toUpperCase() && (
                                        <div
                                          style={{
                                            marginTop: "6px",
                                            color: "#b45309",
                                            fontSize: "12px",
                                            fontWeight: 500,
                                          }}
                                        >
                                          ⚠ Manufacturer mismatch — please verify before updating inventory.
                                        </div>
                                      )}
                                  </div>
                                </div>
                              )}

                            {!invoiceMatchLoading &&
                              invoiceMatches[index]?.match_status === "multiple_matches" && (
                                <span className="invoice-match-warning">
                                  ⚠ Multiple matches — review needed
                                </span>
                              )}

                            {!invoiceMatchLoading &&
                              invoiceMatches[index]?.match_status === "not_found" && (
                                <div
                                  style={{
                                    marginTop: "6px",
                                    fontSize: "12px",
                                  }}
                                >
                                  <span className="invoice-match-warning">
                                    ⚠ Not found in inventory
                                  </span>

                                  <div
                                    style={{
                                      marginTop: "4px",
                                      color: "#64748b",
                                    }}
                                  >
                                    {med.ndc?.trim()
                                      ? "No inventory record matches this NDC. Review this medication before creating a new inventory record."
                                      : "NDC is missing. Enter and verify the NDC before adding this medication to inventory."}
                                  </div>
                                </div>
                              )}
                            
                            {!invoiceMatchLoading &&
                              invoiceMatches[index]?.match_status === "not_found" && (
                                <label
                                  style={{
                                    display: "block",
                                    marginTop: "8px",
                                    fontSize: "12px",
                                    color: "#475569",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={invoiceManualMatches[index] === "new"}
                                    onChange={(event) => {
                                      setInvoiceManualMatches((previous) => ({
                                        ...previous,
                                        [index]: event.target.checked ? "new" : "",
                                      }));
                                    }}
                                    style={{ marginRight: "6px" }}
                                  />
                                  Create new inventory medication
                                </label>
                              )}

                            {!invoiceMatchLoading &&
                              invoiceMatches[index] &&
                              invoiceMatches[index].match_status !== "matched" && (
                              <select
                                className="invoice-manual-match"
                                value={
                                  invoiceManualMatches[index] === "new"
                                    ? ""
                                    : invoiceManualMatches[index] ?? ""
                                }
                                onChange={(event) => {
                                  const selectedMedicationId = event.target.value;

                                  setInvoiceManualMatches((previous) => ({
                                    ...previous,
                                    [index]: selectedMedicationId,
                                  }));
                                }}
                              >
                                <option value="">Select inventory medication...</option>

                                {medications
                                  .filter((item) => {
                                    const invoiceNdc = String(med.ndc ?? "").replace(/\D/g, "");
                                    const inventoryNdc = String(item.ndc ?? "").replace(/\D/g, "");

                                    // Only allow an exact NDC match when the invoice has an NDC.
                                    if (invoiceNdc) {
                                      return invoiceNdc === inventoryNdc;
                                    }

                                    // Missing NDC requires manual review.
                                    return true;
                                  })
                                  .map((item) => (
                                    <option key={item.id} value={item.id}>
                                      {item.name}
                                      {item.manufacturer ? ` — ${item.manufacturer}` : " — Unknown manufacturer"}
                                      {` — NDC: ${item.ndc || "Not available"}`}
                                      {` — Stock: ${item.quantity}`}
                                    </option>
                                  ))}
                              </select>
                            )}

                          </td>
                          {[
                            { field: "manufacturer", type: "text", placeholder: "Manufacturer" },
                            { field: "ndc", type: "text", placeholder: "Enter NDC" },
                            { field: "quantity", type: "number", placeholder: "Qty" },
                            { field: "package_size", type: "number", placeholder: "Size" },
                            { field: "package_unit", type: "text", placeholder: "mL, g, tablets..." },
                            { field: "price_per_package", type: "number", placeholder: "0.00" },
                            { field: "total_price", type: "number", placeholder: "0.00" },
                          ].map(({ field, type, placeholder }) => (
                            <td key={field}>
                              <input
                                type={type}
                                min={type === "number" ? "0" : undefined}
                                step={
                                  field === "quantity"
                                    ? "1"
                                    : type === "number"
                                      ? "any"
                                      : undefined
                                }
                                placeholder={placeholder}
                                value={med[field] ?? ""}
                                onChange={(event) => {
                                  const value = event.target.value;

                                  setInvoiceData((previous) => ({
                                    ...previous,
                                    medications: previous.medications.map((item, i) =>
                                      i === index
                                        ? {
                                            ...item,
                                            [field]: value,
                                          }
                                        : item
                                    ),
                                  }));

                                  if (field === "ndc") {
                                    setInvoiceMatches([]);

                                    setInvoiceManualMatches((previous) => {
                                      const updated = { ...previous };
                                      delete updated[index];
                                      return updated;
                                    });
                                  }
                                }}
                                onBlur={() => {
                                  if (field === "ndc") {
                                    matchInvoiceMedications(invoiceData.medications ?? []);
                                  }
                                }}
                              />
                              {field === "package_size" &&
                                (med.package_size === null ||
                                  med.package_size === undefined ||
                                  med.package_size === "") && (
                                  <span className="invoice-size-warning">
                                    ⚠ Verify package size
                                  </span>
                                )}
                              {field === "package_size" &&
                                med.quantity !== null &&
                                med.quantity !== undefined &&
                                med.quantity !== "" &&
                                med.package_size !== null &&
                                med.package_size !== undefined &&
                                med.package_size !== "" &&
                                Number.isInteger(Number(med.quantity)) &&
                                Number(med.quantity) > 0 &&
                                Number.isInteger(Number(med.package_size)) &&
                                Number(med.package_size) > 0 && (
                                  <div
                                    style={{
                                      marginTop: "6px",
                                      fontSize: "12px",
                                      color: "#475569",
                                      fontWeight: 500,
                                    }}
                                  >
                                    Total units:{" "}
                                    {(
                                      Number(med.quantity) * Number(med.package_size)
                                    ).toLocaleString()}
                                  </div>
                                )}

                              {field === "total_price" &&
                                med.quantity !== null &&
                                med.quantity !== undefined &&
                                med.quantity !== "" &&
                                med.price_per_package !== null &&
                                med.price_per_package !== undefined &&
                                med.price_per_package !== "" &&
                                med.total_price !== null &&
                                med.total_price !== undefined &&
                                med.total_price !== "" &&
                                Number.isFinite(Number(med.quantity)) &&
                                Number.isFinite(Number(med.price_per_package)) &&
                                Number.isFinite(Number(med.total_price)) &&
                                Math.abs(
                                  Math.round(Number(med.quantity) * Number(med.price_per_package) * 100) -
                                  Math.round(Number(med.total_price) * 100)
                                ) >= 1 && (
                                  <span className="invoice-price-warning">
                                    ⚠ Total doesn't match
                                  </span>
                                )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p style={{ marginTop: 16, color: "#64748b" }}>
                  Please review all extracted information carefully.
                  No inventory changes have been made.
                </p>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: "20px",
                  }}
                >
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => {
                      if (
                        !invoiceData.invoice_date ||
                        !/^\d{4}-\d{2}-\d{2}$/.test(String(invoiceData.invoice_date))
                      ) {
                        alert(
                          "A valid invoice date is required before updating inventory. Please enter or verify the invoice date."
                        );
                        return;
                      }
                      if (!String(invoiceData.supplier ?? "").trim()) {
                        alert(
                          "A supplier name is required before updating inventory. Please enter or verify the supplier name."
                        );
                        return;
                      }
                      if (invoiceMatchLoading) {
                        alert(
                          "Please wait until MedStock finishes checking the invoice medications against your inventory."
                        );
                        return;
                      }

                      if (invoiceMatchError || invoiceMatches.length !== invoiceData.medications.length) {
                        alert(
                          "Inventory matching is incomplete or failed. Please recheck the invoice medications before confirming."
                        );
                        return;
                      }
                      if (!invoiceData.medications?.length) {
                        alert(
                          "This invoice does not contain any medications. Please upload an invoice with at least one medication."
                        );
                        return;
                      }
                      const missingName = invoiceData.medications.find(
                        (med) => !String(med.name ?? "").trim()
                      );

                      if (missingName) {
                        alert(
                          "Every medication must have a name before confirming the invoice. Please review any missing medication names."
                        );
                        return;
                      }

                      const unresolvedMedication = invoiceData.medications.find((med, index) => {
                      const match = invoiceMatches[index];
                      const manualSelection = invoiceManualMatches[index];

                      if (!match) {
                        return true;
                      }

                      if (match.match_status === "matched") {
                        return !match.inventory_match?.id;
                      }

                      if (manualSelection === "new") {
                        return match.match_status !== "not_found";
                      }

                      if (manualSelection) {
                        return !match.candidates?.some(
                          (candidate) => String(candidate.id) === String(manualSelection)
                        );
                      }

                      return true;
                    });

                    if (unresolvedMedication) {
                      alert(
                        "Every invoice medication must have a resolved inventory action. Please review unmatched medications and select an existing inventory record or choose to create a new one."
                      );
                      return;
                    }
                      const invalidNdc = invoiceData.medications.find((med) => {
                        const normalizedNdc = String(med.ndc ?? "").replace(/\D/g, "");

                        return !/^\d{11}$/.test(normalizedNdc);
                      });

                      if (invalidNdc) {
                        alert(
                          "Every medication must have a valid 11-digit NDC before confirming the invoice. Please review any missing or invalid NDCs."
                        );
                        return;
                      }
                      const invalidMedication = (invoiceData.medications ?? []).find((med) => {
                        const quantity = Number(med.quantity);
                        const packageSize = Number(med.package_size);

                        return (
                          med.quantity === null ||
                          med.quantity === undefined ||
                          String(med.quantity).trim() === "" ||
                          !Number.isSafeInteger(quantity) ||
                          quantity <= 0 ||
                          med.package_size === null ||
                          med.package_size === undefined ||
                          String(med.package_size).trim() === "" ||
                          !Number.isSafeInteger(packageSize) ||
                          packageSize <= 0 ||
                          !Number.isSafeInteger(quantity * packageSize)
                        );
                      });

                      if (invalidMedication) {
                        alert(
                          "Please enter a valid quantity and package size for every medication. Both must be positive whole numbers."
                        );
                        return;
                      }

                      alert(
                        "Invoice quantities are valid. Inventory confirmation is not enabled yet."
                      );
                    }}
                  >
                    Confirm Invoice & Update Inventory
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
        {activePage === "history" && (
          <section className="inventory-panel">
            <div className="panel-heading">
              <div>
                <h2>Stock movement history</h2>
                <p>Review previously recorded inventory changes.</p>
              </div>

              <button
                type="button"
                className="refresh-button"
                onClick={fetchMovements}
              >
                <RefreshCw size={16} /> Refresh history
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Medication</th>
                    <th>Movement</th>
                    <th>Quantity change</th>
                    <th>Reason</th>
                  </tr>
                </thead>

                <tbody>
                  {movements.map((movement) => (
                    <tr key={movement.id}>
                      <td>
                        {movement.created_at
                          ? new Date(movement.created_at).toLocaleString()
                          : "—"}
                      </td>
                      <td>
                        <strong>{movement.medication_name}</strong>
                      </td>
                      <td>
                        {movement.movement_type === "received"
                          ? "Received"
                          : movement.movement_type === "removed"
                            ? "Removed"
                            : "Adjustment"}
                      </td>
                      <td>
                        <strong>
                          {movement.quantity_change > 0 ? "+" : ""}
                          {movement.quantity_change}
                        </strong>
                      </td>
                      <td>{movement.reason || "—"}</td>
                    </tr>
                  ))}

                  {movements.length === 0 && (
                    <tr>
                      <td colSpan="5" className="empty-state">
                        No stock movements recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}


        <footer className="page-footer">
          MedStock · Pharmacy Inventory Management
        </footer>
      </main>
    </div>
  );
}

export default App;
