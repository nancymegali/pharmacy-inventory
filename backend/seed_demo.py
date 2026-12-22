import requests
import re
import random
from datetime import date, timedelta
from decimal import Decimal
from dotenv import load_dotenv
from sqlalchemy import text

from app.main import engine

load_dotenv()

DEMO_PHARMACY_ID = 5

FDA_URL = "https://api.fda.gov/drug/ndc.json"

MEDICATIONS = [
    "Lisinopril",
    "Amlodipine",
    "Losartan",
    "Metoprolol Tartrate",
    "Hydrochlorothiazide",
    "Valsartan",
    "Carvedilol",
    "Atenolol",
    "Atorvastatin",
    "Rosuvastatin",
    "Simvastatin",
    "Pravastatin",
    "Metformin",
    "Glipizide",
    "Glimepiride",
    "Jardiance",
    "Farxiga",
    "Januvia",
    "Amoxicillin",
    "Azithromycin",
    "Cephalexin",
    "Doxycycline",
    "Ciprofloxacin",
    "Clindamycin",
    "Sertraline",
    "Escitalopram",
    "Fluoxetine",
    "Bupropion",
    "Duloxetine",
    "Trazodone",
    "Gabapentin",
    "Pregabalin",
    "Levothyroxine",
    "Omeprazole",
    "Pantoprazole",
    "Famotidine",
    "Montelukast",
    "Cetirizine",
    "Loratadine",
    "Fluticasone",
    "Albuterol",
    "Prednisone",
    "Meloxicam",
    "Ibuprofen",
    "Ondansetron",
    "Hydroxyzine",
    "Tamsulosin",
    "Finasteride",
    "Clopidogrel",
    "Eliquis",
    "Hydrocortisone",
    "Triamcinolone Acetonide",
    "Clotrimazole",
    "Mupirocin",
    "Ketoconazole",
    "Nystatin",
    "Amoxicillin for Suspension",
    "Cephalexin for Suspension",
]

WHOLESALERS = [
    "Cardinal Health",
    "McKesson",
    "API",
    "Anda",
    "SmartSource",
]

PREFERRED_MANUFACTURERS = [
    "Aurobindo",
    "Teva",
    "Lupin",
    "Zydus",
    "Amneal",
    "Cipla",
    "Sun Pharma",
    "Dr. Reddy",
    "Glenmark",
    "Torrent",
    "Accord",
    "Macleods",
    "Camber",
    "Sandoz",
    "Apotex",
    "Hikma",
    "Unichem",
    "Granules",
    "Rising",
    "ScieGen",
    "Ajanta",
    "Bionpharma",
]

EXCLUDED_LABELERS = [
    "Bryant Ranch",
    "RemedyRepack",
    "Preferred Pharmaceuticals",
    "A-S Medication Solutions",
    "NuCare",
    "ASCLEMED",
    "Proficient Rx",
    "PD-Rx",
    "Direct_Rx",
    "Sportpharm",
    "Aphena",
    "Repack",
]

PREFERRED_STRENGTHS = {
    "Lisinopril": ["10 mg", "20 mg", "40 mg"],
    "Amlodipine": ["5 mg", "10 mg"],
    "Losartan": ["25 mg", "50 mg", "100 mg"],
    "Metoprolol Tartrate": ["25 mg", "50 mg"],
    "Hydrochlorothiazide": ["12.5 mg", "25 mg"],
    "Valsartan": ["80 mg", "160 mg", "320 mg"],
    "Carvedilol": ["6.25 mg", "12.5 mg", "25 mg"],
    "Atenolol": ["25 mg", "50 mg", "100 mg"],
    "Atorvastatin": ["10 mg", "20 mg", "40 mg", "80 mg"],
    "Rosuvastatin": ["5 mg", "10 mg", "20 mg"],
    "Simvastatin": ["10 mg", "20 mg", "40 mg"],
    "Pravastatin": ["20 mg", "40 mg", "80 mg"],
    "Metformin": ["500 mg", "1000 mg"],
    "Glipizide": ["5 mg", "10 mg"],
    "Glimepiride": ["1 mg", "2 mg", "4 mg"],
    "Jardiance": ["10 mg", "25 mg"],
    "Farxiga": ["5 mg", "10 mg"],
    "Januvia": ["25 mg", "50 mg", "100 mg"],
    "Amoxicillin": ["500 mg"],
    "Azithromycin": ["250 mg", "500 mg"],
    "Cephalexin": ["500 mg"],
    "Doxycycline": ["100 mg"],
    "Ciprofloxacin": ["250 mg", "500 mg"],
    "Clindamycin": ["150 mg", "300 mg"],
    "Sertraline": ["25 mg", "50 mg", "100 mg"],
    "Escitalopram": ["10 mg", "20 mg"],
    "Fluoxetine": ["10 mg", "20 mg", "40 mg"],
    "Bupropion": ["75 mg", "100 mg", "150 mg", "300 mg"],
    "Duloxetine": ["20 mg", "30 mg", "60 mg"],
    "Trazodone": ["50 mg", "100 mg", "150 mg"],
    "Gabapentin": ["100 mg", "300 mg", "600 mg"],
    "Pregabalin": ["50 mg", "75 mg", "150 mg"],
    "Levothyroxine": [
        "25 mcg", "50 mcg", "75 mcg", "88 mcg",
        "100 mcg", "112 mcg", "125 mcg", "150 mcg"
    ],
    "Omeprazole": ["20 mg", "40 mg"],
    "Pantoprazole": ["20 mg", "40 mg"],
    "Famotidine": ["20 mg", "40 mg"],
    "Montelukast": ["10 mg"],
    "Cetirizine": ["10 mg"],
    "Loratadine": ["10 mg"],
    "Prednisone": ["5 mg", "10 mg", "20 mg"],
    "Meloxicam": ["7.5 mg", "15 mg"],
    "Ibuprofen": ["400 mg", "600 mg", "800 mg"],
    "Ondansetron": ["4 mg", "8 mg"],
    "Hydroxyzine": ["10 mg", "25 mg", "50 mg"],
    "Tamsulosin": ["0.4 mg"],
    "Finasteride": ["1 mg", "5 mg"],
    "Clopidogrel": ["75 mg"],
    "Eliquis": ["2.5 mg", "5 mg"],
    "Hydrocortisone": ["2.5%", "25 mg/g"],
    "Triamcinolone Acetonide": ["0.1%", "1 mg/g"],
    "Clotrimazole": ["1%", "10 mg/g"],
    "Mupirocin": ["2%", "20 mg/g"],
    "Ketoconazole": ["2%", "20 mg/g"],
    "Nystatin": ["100000 units/g", "100000 [USP'U]/g"],
        "Amoxicillin for Suspension": [
        "400 mg/5 mL",
        "400 mg/5mL",
        "80 mg/mL",
        "80 mg/1 mL",
        "80 mg/1mL",
    ],
    "Cephalexin for Suspension": [
        "250 mg/5 mL",
        "250 mg/5mL",
        "50 mg/mL",
        "50 mg/1 mL",
        "50 mg/1mL",
    ],
}

MULTI_STRENGTH_MEDICATIONS = {
    "Lisinopril": 3,
    "Amlodipine": 2,
    "Losartan": 3,
    "Metoprolol Tartrate": 2,
    "Atorvastatin": 3,
    "Rosuvastatin": 3,
    "Metformin": 2,
    "Sertraline": 3,
    "Escitalopram": 2,
    "Gabapentin": 3,
    "Levothyroxine": 4,
    "Prednisone": 3,
    "Ibuprofen": 3,
}

BRAND_MEDICATIONS = [
    "Eliquis",
    "Jardiance",
    "Farxiga",
    "Januvia",
]

BRAND_MANUFACTURERS = {
    "Jardiance": "Boehringer Ingelheim",
    "Farxiga": "AstraZeneca",
    "Januvia": "Merck",
    "Eliquis": "Squibb",
}

BRAND_PACKAGE_SIZES = {
    "Jardiance": 30,
    "Farxiga": 30,
    "Januvia": 30,
    "Eliquis": 60,
}

BRAND_PACKAGE_PRICES = {
    "Eliquis": (500, 650, 60),
    "Jardiance": (500, 650, 30),
    "Farxiga": (500, 650, 30),
    "Januvia": (450, 600, 30),
}

GENERIC_UNIT_PRICE_RANGES = {
    "Lisinopril": (0.02, 0.08),
    "Amlodipine": (0.02, 0.08),
    "Losartan": (0.03, 0.10),
    "Metformin": (0.02, 0.08),
    "Atorvastatin": (0.03, 0.12),
    "Rosuvastatin": (0.04, 0.15),
    "Amoxicillin": (0.08, 0.25),
    "Azithromycin": (0.30, 0.80),
    "Levothyroxine": (0.08, 0.25),
    "Gabapentin": (0.03, 0.12),
    "Pregabalin": (0.08, 0.30),
    "Duloxetine": (0.08, 0.30),
    "Ondansetron": (0.10, 0.40),
    "Albuterol": (15, 45),
    "Fluticasone": (8, 25),
    "Hydrocortisone": (3, 10),
    "Triamcinolone Acetonide": (4, 12),
    "Clotrimazole": (3, 9),
    "Mupirocin": (5, 15),
    "Ketoconazole": (6, 18),
    "Nystatin": (5, 15),
}

def normalize_ndc(ndc):
    parts = ndc.strip().split("-")

    if len(parts) != 3:
        return None

    if not all(part.isdigit() for part in parts):
        return None

    lengths = tuple(len(part) for part in parts)

    if lengths not in [
        (4, 4, 2),
        (5, 3, 2),
        (5, 4, 1),
        (5, 4, 2),
    ]:
        return None

    return (
        f"{parts[0].zfill(5)}-"
        f"{parts[1].zfill(4)}-"
        f"{parts[2].zfill(2)}"
    )


def fetch_fda_medication(name):
    if name in BRAND_MEDICATIONS:
        search_query = (
            f'(brand_name.exact:"{name}" OR '
            f'brand_name:"{name}") '
            f'AND finished:true'
        )

    elif name in ["Cetirizine", "Loratadine"]:
        search_query = (
            f'(generic_name.exact:"{name}" OR '
            f'brand_name.exact:"{name}" OR '
            f'generic_name:"{name}") '
            f'AND finished:true '
            f'AND product_type:"HUMAN OTC DRUG"'
        )

    elif name.endswith(" for Suspension"):
        generic_name = name.replace(" for Suspension", "")

        search_query = (
            f'generic_name:"{generic_name}" '
            f'AND dosage_form:"POWDER, FOR SUSPENSION" '
            f'AND marketing_category:("ANDA" OR "NDA") '
            f'AND finished:true'
        )
    else:
        search_query = (
            f'(generic_name.exact:"{name}" OR '
            f'brand_name.exact:"{name}" OR '
            f'generic_name:"{name}") '
            f'AND marketing_category:("ANDA" OR "NDA") '
            f'AND finished:true '
            f'AND product_type:"HUMAN PRESCRIPTION DRUG"'
        )

    params = {
        "search": search_query,
        "limit": 1000,
    }

    try:
        response = requests.get(
            FDA_URL,
            params=params,
            timeout=30
        )

        if response.status_code == 404:
            print(f"No FDA results found for {name}")
            return []

        response.raise_for_status()

        return response.json().get("results", [])

    except requests.RequestException as e:
        print(f"FDA request failed for {name}: {e}")
        return []
    

def extract_package_size(description):
    if not description:
        return None

    # Tablets and capsules in bottles
    match = re.search(
        r"\b(\d+)\s+(TABLETS?|CAPSULES?)"
        r"[^;]*?\s+in\s+1\s+BOTTLE\b",
        description,
        re.IGNORECASE
    )

    if match:
        size = int(match.group(1))
        return size if size > 0 else None

    # Creams and ointments in tubes
    if re.search(
        r"\b\d+(?:\.\d+)?\s*g\s+in\s+1\s+TUBE\b",
        description,
        re.IGNORECASE
    ):
        return 1

    # Liquid medications and powders for suspension in bottles
    if re.search(
        r"\b\d+(?:\.\d+)?\s*(mL|g|GRAMS?)\s+in\s+1\s+BOTTLE\b",
        description,
        re.IGNORECASE
    ):
        return 1

    # Individually packaged inhalers and nasal sprays
    match = re.search(
        r"\b1\s+(INHALER|CANISTER|BOTTLE|AEROSOL)\b",
        description,
        re.IGNORECASE
    )

    if match and re.search(
        r"(ACTUATION|SPRAY|INHALER|AEROSOL)",
        description,
        re.IGNORECASE
    ):
        return 1

    return None

def clean_strength(strength):
    strength = strength.strip()

    strength = re.sub(r"/1$", "", strength)
    strength = re.sub(r"\bug\b", "mcg", strength)
    strength = re.sub(r"^\.(\d+)", r"0.\1", strength)

    # Convert strengths below 1 mg to mcg
    match = re.fullmatch(
        r"(0\.\d+)\s*mg",
        strength,
        re.IGNORECASE
    )

    if match:
        value = Decimal(match.group(1)) * 1000

        # Preserve common strengths such as tamsulosin 0.4 mg
        if value <= 300:
            strength = f"{value.normalize():f} mcg"

    return strength.strip()


def clean_medication_name(name):
    name = re.sub(
        r"\s+\d*\.?\d+\s*(mg|mcg|ug|g)$",
        "",
        name,
        flags=re.IGNORECASE
    )

    return name.strip().title()


def extract_medication_details(record):
    name = record.get("brand_name") or record.get("generic_name")
    labeler = record.get("labeler_name")
    dosage_form = record.get("dosage_form")

    ingredients = record.get("active_ingredients", [])

    # Exclude combination medications
    if len(ingredients) != 1:
        return []

    strength = " / ".join(
        clean_strength(ingredient["strength"])
        for ingredient in ingredients
        if ingredient.get("strength")
    )

    # Clarify strength units for respiratory medications
    if re.fullmatch(r"\d+(\.\d+)?\s*mcg", strength):
        if "aerosol" in (dosage_form or "").lower():
            strength += "/actuation"

        elif "spray" in (dosage_form or "").lower():
            strength += "/spray"

    if not all([name, labeler, dosage_form, strength]):
        return []
    
    # Exclude unwanted repackagers
    if any(
        excluded.lower() in labeler.lower()
        for excluded in EXCLUDED_LABELERS
    ):
        return []

    medications = []

    for package in record.get("packaging", []):
        ndc = normalize_ndc(package.get("package_ndc", ""))

        package_size = extract_package_size(
            package.get("description", "")
        )

        if not ndc or not package_size:
            continue

        # Only accept common retail pharmacy bottle sizes
        if package_size == 1:
            if not any(
                form in dosage_form.lower()
                for form in [
                    "aerosol",
                    "spray",
                    "inhalation",
                    "cream",
                    "ointment",
                    "suspension",
                ]
            ):
                continue
        elif package_size not in [30, 60, 90, 100, 180, 250, 500, 1000]:
            continue

        medications.append({
            "name": clean_medication_name(name),
            "manufacturer": labeler,
            "strength": strength,
            "dosage_form": dosage_form.title(),
            "ndc": ndc,
            "package_size": package_size,
        })

    return medications


def generate_inventory_data(medication):
    package_size = medication["package_size"]

    # Simulated wholesale pricing
    name = medication["name"].lower()

    brand_range = next(
        (
            price_range
            for drug, price_range in BRAND_PACKAGE_PRICES.items()
            if name.startswith(drug.lower())
        ),
        None
    )

    if brand_range:
        min_price, max_price, reference_size = brand_range

        estimated_price = (
            random.uniform(min_price, max_price)
            * package_size / reference_size
        )
    else:
        unit_range = next(
            (
                price_range
                for drug, price_range in GENERIC_UNIT_PRICE_RANGES.items()
                if name.startswith(drug.lower())
            ),
            (0.03, 0.20)
        )

        estimated_price = random.uniform(*unit_range) * package_size

    # Override pricing for oral suspension bottles
    if "suspension" in medication["dosage_form"].lower():
        estimated_price = random.uniform(4, 15)

    package_price = Decimal(
        str(round(estimated_price, 2))
    )

    unit_price = (
        package_price / Decimal(package_size)
    ).quantize(Decimal("0.01"))

    if package_size == 1:
        reorder_level = random.choice([3, 5, 10])
    else:
        reorder_level = random.choice([30, 50, 100, 150])

    # Create a mix of inventory statuses
    stock_status = random.choices(
        ["normal", "low", "out"],
        weights=[75, 18, 7]
    )[0]

    if stock_status == "out":
        quantity = 0
    elif stock_status == "low":
        quantity = random.randint(1, reorder_level - 1)
    else:
        quantity = random.randint(
            reorder_level + 1,
            reorder_level + package_size * 5
        )

    # Create a mix of expiration statuses
    expiration_status = random.choices(
        ["normal", "expiring", "expired"],
        weights=[80, 15, 5]
    )[0]

    if expiration_status == "expired":
        expiration_days = -random.randint(1, 90)
    elif expiration_status == "expiring":
        expiration_days = random.randint(1, 30)
    else:
        expiration_days = random.randint(120, 900)

    expiration_date = date.today() + timedelta(
        days=expiration_days
    )

    return {
        **medication,
        "pharmacy_id": DEMO_PHARMACY_ID,
        "quantity": quantity,
        "reorder_level": reorder_level,
        "unit_price": unit_price,
        "package_price": package_price,
        "expiration_date": expiration_date,
        "supplier": random.choice(WHOLESALERS),
    }

def collect_demo_medications():
    demo_medications = []
    seen_ndcs = set()

    for medication_name in MEDICATIONS:
        print(f"Searching FDA for {medication_name}...")

        records = fetch_fda_medication(medication_name)

        if medication_name in BRAND_MEDICATIONS + [
            "Cetirizine",
            "Loratadine",
            "Amoxicillin for Suspension",
            "Cephalexin for Suspension",
        ]:
            print(f"\n--- DEBUG: {medication_name} ---")

            for record in records[:10]:
                print("Name:", record.get("brand_name"))
                print("Labeler:", record.get("labeler_name"))
                print("Ingredients:", record.get("active_ingredients"))
                print("Dosage form:", record.get("dosage_form"))

                for package in record.get("packaging", []):
                    print("Package:", package.get("description"))

                print()

        candidates = []

        for record in records:
            candidates.extend(
                extract_medication_details(record)
            )

        # Restrict selected medications to preferred strengths
        preferred_strengths = PREFERRED_STRENGTHS.get(
            medication_name
        )

        if preferred_strengths:
            candidates = [
                medication
                for medication in candidates
                if medication["strength"] in preferred_strengths
            ]

        # Exclude unwanted product variations
        candidates = [
            medication
            for medication in candidates
            if "sprinkle" not in medication["name"].lower()
        ]

        # Require appropriate respiratory dosage forms
        if medication_name == "Albuterol":
            candidates = [
                medication
                for medication in candidates
                if "aerosol" in medication["dosage_form"].lower()
                and medication["package_size"] == 1
            ]

        elif medication_name == "Fluticasone":
            candidates = [
                medication
                for medication in candidates
                if "spray" in medication["dosage_form"].lower()
                and medication["package_size"] == 1
            ]

        # Require appropriate topical and suspension dosage forms
        required_forms = {
            "Hydrocortisone": "cream",
            "Triamcinolone Acetonide": "cream",
            "Clotrimazole": "cream",
            "Mupirocin": "ointment",
            "Ketoconazole": "cream",
            "Nystatin": "cream",
            "Amoxicillin for Suspension": "suspension",
            "Cephalexin for Suspension": "suspension",
        }

        required_form = required_forms.get(medication_name)

        if required_form:
            candidates = [
                medication
                for medication in candidates
                if required_form in medication["dosage_form"].lower()
            ]

        # Require original brand labelers and standard package sizes
        if medication_name in BRAND_MANUFACTURERS:
            candidates = [
                medication
                for medication in candidates
                if (
                    medication["name"].lower()
                    == medication_name.lower()
                    and BRAND_MANUFACTURERS[medication_name].lower()
                    in medication["manufacturer"].lower()
                    and medication["package_size"]
                    == BRAND_PACKAGE_SIZES[medication_name]
                )
            ]

        # Require generic hydrocortisone cream
        if medication_name == "Hydrocortisone":
            candidates = [
                medication
                for medication in candidates
                if medication["name"].lower() == "hydrocortisone"
            ]

        # Require standard OTC allergy tablets
        if medication_name in ["Cetirizine", "Loratadine"]:
            candidates = [
                medication
                for medication in candidates
                if medication["dosage_form"].lower() == "tablet"
            ]

        random.shuffle(candidates)

        # Prioritize commonly stocked pharmaceutical companies
        candidates.sort(
            key=lambda medication: any(
                manufacturer.lower() in medication["manufacturer"].lower()
                for manufacturer in PREFERRED_MANUFACTURERS
            ),
            reverse=True
        )

        max_products = MULTI_STRENGTH_MEDICATIONS.get(
            medication_name, 1
        )

        selected_count = 0
        selected_strengths = set()

        for medication in candidates:
            ndc = medication["ndc"]

            # Avoid selecting the same strength twice
            if medication["strength"] in selected_strengths:
                continue

            # Prevent duplicate NDCs
            if ndc in seen_ndcs:
                continue

            # Validate database column lengths
            if (
                len(medication["name"]) > 150
                or len(medication["manufacturer"]) > 100
                or len(medication["strength"]) > 50
                or len(medication["dosage_form"]) > 50
            ):
                continue

            # Format topical medication strengths
            if any(
                form in medication["dosage_form"].lower()
                for form in ["cream", "ointment"]
            ):
                strength = medication["strength"]

                match = re.fullmatch(
                    r"(\d+(?:\.\d+)?)\s*mg/g",
                    strength,
                    re.IGNORECASE
                )

                if match:
                    percentage = Decimal(match.group(1)) / 10
                    medication["strength"] = (
                        f"{percentage.normalize():f}%"
                    )

                elif strength == "100000 [USP'U]/g":
                    medication["strength"] = "100,000 units/g"

            # Format oral suspension strengths
            if "suspension" in medication["dosage_form"].lower():
                strength = medication["strength"]

                match = re.fullmatch(
                    r"(\d+(?:\.\d+)?)\s*mg/\s*(?:1\s*)?mL",
                    strength,
                    re.IGNORECASE
                )

                if match:
                    concentration = Decimal(match.group(1)) * 5

                    medication["strength"] = (
                        f"{concentration.normalize():f} mg/5 mL"
                    )
                else:
                    medication["strength"] = re.sub(
                        r"/\s*5\s*mL",
                        "/5 mL",
                        strength,
                        flags=re.IGNORECASE
                    )

            inventory_record = generate_inventory_data(
                medication
            )

            demo_medications.append(inventory_record)
            seen_ndcs.add(ndc)

            print(
                f"Added: {medication['name']} "
                f"{medication['strength']} | "
                f"NDC: {ndc} | "
                f"Package: {medication['package_size']}"
            )

            selected_strengths.add(medication["strength"])
            selected_count += 1

            if selected_count >= max_products:
                break

    print(
        f"\nTotal medications collected: "
        f"{len(demo_medications)}"
    )

    return demo_medications

def insert_demo_medications(medications):
    if not medications:
        print("No medications to insert.")
        return

    with engine.begin() as connection:

        # Verify that pharmacy ID 5 is the demo pharmacy
        pharmacy = connection.execute(
            text("""
                SELECT id, store_name
                FROM pharmacies
                WHERE id = :pharmacy_id
            """),
            {"pharmacy_id": DEMO_PHARMACY_ID}
        ).mappings().first()

        if (
            not pharmacy
            or pharmacy["store_name"] != "MedStock Demo Pharmacy"
        ):
            raise RuntimeError(
                "Demo pharmacy could not be verified. "
                "Insertion cancelled."
            )

        # Retrieve existing demo NDCs
        existing_ndcs = set(
            connection.execute(
                text("""
                    SELECT ndc
                    FROM medications
                    WHERE pharmacy_id = :pharmacy_id
                """),
                {"pharmacy_id": DEMO_PHARMACY_ID}
            ).scalars().all()
        )

        inserted = 0

        for medication in medications:
            if medication["ndc"] in existing_ndcs:
                continue

            medication["pharmacy_id"] = DEMO_PHARMACY_ID

            connection.execute(
                text("""
                    INSERT INTO medications (
                        pharmacy_id,
                        name,
                        manufacturer,
                        strength,
                        dosage_form,
                        ndc,
                        quantity,
                        reorder_level,
                        unit_price,
                        expiration_date,
                        supplier,
                        package_size,
                        package_price
                    )
                    VALUES (
                        :pharmacy_id,
                        :name,
                        :manufacturer,
                        :strength,
                        :dosage_form,
                        :ndc,
                        :quantity,
                        :reorder_level,
                        :unit_price,
                        :expiration_date,
                        :supplier,
                        :package_size,
                        :package_price
                    )
                """),
                medication
            )

            existing_ndcs.add(medication["ndc"])
            inserted += 1

    print(f"\nSuccessfully inserted {inserted} medications.")

def main():
    print("Starting MedStock demo inventory setup...\n")

    random.seed(42)

    medications = collect_demo_medications()

    if not medications:
        print("No valid medications found. Setup cancelled.")
        return

    print("\n--- DEMO INVENTORY PREVIEW ---")

    for index, medication in enumerate(medications, start=1):
        print(
            f"{index}. {medication['name']} "
            f"{medication['strength']} | "
            f"NDC: {medication['ndc']} | "
            f"Manufacturer/Labeler: {medication['manufacturer']} | "
            f"Package: {medication['package_size']} | "
            f"Price: ${medication['package_price']} | "
            f"Supplier: {medication['supplier']}"
        )

    print(f"\nTotal medications ready: {len(medications)}")

    confirmation = input(
        "\nInsert these medications into the demo pharmacy? (yes/no): "
    )

    if confirmation.strip().lower() == "yes":
        insert_demo_medications(medications)
    else:
        print("Cancelled. No database changes were made.")


if __name__ == "__main__":
    main()

