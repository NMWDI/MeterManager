from base64 import b64encode
from enum import Enum
from datetime import date, datetime
from io import BytesIO
from pathlib import Path

import matplotlib
matplotlib.use("Agg")

from jinja2 import Environment, FileSystemLoader, select_autoescape
from matplotlib.pyplot import close, figure
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload
from weasyprint import HTML

from api.models.meter import (
    ActivityTypeLU,
    MeterActivities,
    MeterObservations,
    Meters,
    MeterTypeLU,
    MeterStatusLU,
)
from api.models.location import Locations
from api.models.part import Parts, PartsUsed
from api.models.well import Wells
from api.services.storage import create_signed_url


TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates"
templates = Environment(
    loader=FileSystemLoader(TEMPLATES_DIR),
    autoescape=select_autoescape(["html", "xml"]),
)


class HistoryType(Enum):
    Activity = "Activity"
    Observation = "Observation"
    LocationChange = "LocationChange"


def get_meter_history(db: Session, meter_id: int):
    activities = (
        db.scalars(
            select(MeterActivities)
            .options(
                joinedload(MeterActivities.location),
                joinedload(MeterActivities.submitting_user),
                joinedload(MeterActivities.activity_type),
                joinedload(MeterActivities.parts_used_links)
                .joinedload(PartsUsed.part)
                .joinedload(Parts.part_type),
                joinedload(MeterActivities.notes),
                joinedload(MeterActivities.services_performed),
            )
            .filter(MeterActivities.meter_id == meter_id)
        )
        .unique()
        .all()
    )

    observations = db.scalars(
        select(MeterObservations)
        .options(
            joinedload(MeterObservations.submitting_user),
            joinedload(MeterObservations.observed_property),
            joinedload(MeterObservations.unit),
            joinedload(MeterObservations.location),
        )
        .filter(MeterObservations.meter_id == meter_id)
    ).all()

    formatted_history_items = []
    item_id = 0

    for activity in activities:
        activity.location.geom = None
        activity_well = db.scalars(
            select(Wells).where(Wells.location_id == activity.location_id)
        ).first()
        photos = [
            {
                "id": photo.id,
                "file_name": photo.file_name,
                "url": create_signed_url(photo.gcs_path),
                "uploaded_at": photo.uploaded_at,
            }
            for photo in activity.photos
        ]
        formatted_history_items.append(
            {
                "id": item_id,
                "history_type": HistoryType.Activity,
                "well": activity_well,
                "location": activity.location,
                "activity_type": activity.activity_type_id,
                "date": activity.timestamp_start,
                "history_item": activity,
                "photos": photos,
            }
        )
        item_id += 1

    for observation in observations:
        observation.location.geom = None
        observation_well = db.scalars(
            select(Wells).where(Wells.location_id == observation.location_id)
        ).first()
        formatted_history_items.append(
            {
                "id": item_id,
                "history_type": HistoryType.Observation,
                "well": observation_well,
                "location": observation.location,
                "date": observation.timestamp,
                "history_item": observation,
            }
        )
        item_id += 1

    formatted_history_items.sort(key=lambda item: item["date"], reverse=True)
    return formatted_history_items


def _meter_type_label(meter_type: MeterTypeLU) -> str:
    size_label = f'{meter_type.size:g}"' if meter_type.size is not None else None

    return " ".join(
        filter(
            None,
            [
                meter_type.brand,
                meter_type.series,
                meter_type.model,
                size_label,
            ],
        )
    )


def _make_meter_type_bar_chart(type_totals: list[dict], series_label: str) -> str:
    if not type_totals:
        return ""

    labels = [row["meter_type"] for row in type_totals]
    quantities = [row["quantity"] for row in type_totals]
    width = max(8, min(14, len(labels) * 1.2))

    fig = figure(figsize=(width, 5))
    ax = fig.add_subplot(111)
    bars = ax.bar(labels, quantities, label=series_label, color="#1976d2")

    ax.set_title("Meter Type Totals")
    ax.set_xlabel("Meter Type")
    ax.set_ylabel("Quantity")
    ax.set_ylim(0, max(quantities) + 1)
    ax.legend()
    ax.bar_label(bars, padding=3)
    ax.tick_params(axis="x", labelrotation=35)

    fig.tight_layout()
    buf = BytesIO()
    fig.savefig(buf, format="png", bbox_inches="tight")
    close(fig)
    return b64encode(buf.getvalue()).decode("utf-8")


def get_sold_meters_report(
    db: Session,
    from_date: date,
    to_date: date,
    min_size: int | None = None,
    max_size: int | None = None,
):
    start_dt = datetime.combine(from_date, datetime.min.time())
    end_dt = datetime.combine(to_date, datetime.max.time())

    stmt = (
        select(MeterActivities, Meters, MeterTypeLU)
        .join(ActivityTypeLU, ActivityTypeLU.id == MeterActivities.activity_type_id)
        .join(Meters, Meters.id == MeterActivities.meter_id)
        .join(MeterTypeLU, MeterTypeLU.id == Meters.meter_type_id)
        .where(
            ActivityTypeLU.name == "Sell",
            MeterActivities.timestamp_start >= start_dt,
            MeterActivities.timestamp_start <= end_dt,
        )
        .order_by(MeterActivities.timestamp_start.asc(), Meters.serial_number.asc())
    )

    if min_size is not None:
        stmt = stmt.where(MeterTypeLU.size >= min_size)
    if max_size is not None:
        stmt = stmt.where(MeterTypeLU.size <= max_size)

    rows = []
    type_totals_by_id = {}
    total_value = 0.0

    for activity, meter, meter_type in db.execute(stmt).all():
        price = float(meter.price or 0)
        total_value += price
        meter_type_label = _meter_type_label(meter_type)

        rows.append(
            {
                "id": activity.id,
                "activity_id": activity.id,
                "sold_date": activity.timestamp_start,
                "serial_number": meter.serial_number,
                "meter_owner": meter.meter_owner,
                "contact_name": meter.contact_name,
                "price": price,
                "meter_type_id": meter_type.id,
                "meter_type": meter_type_label,
                "brand": meter_type.brand,
                "series": meter_type.series,
                "model": meter_type.model,
                "size": meter_type.size,
                "description": meter_type.description,
            }
        )

        if meter_type.id not in type_totals_by_id:
            type_totals_by_id[meter_type.id] = {
                "id": meter_type.id,
                "meter_type": meter_type_label,
                "brand": meter_type.brand,
                "series": meter_type.series,
                "model": meter_type.model,
                "size": meter_type.size,
                "description": meter_type.description,
                "quantity": 0,
                "total_value": 0.0,
            }
        type_totals_by_id[meter_type.id]["quantity"] += 1
        type_totals_by_id[meter_type.id]["total_value"] += price

    type_totals = sorted(
        type_totals_by_id.values(),
        key=lambda row: (row["size"] is None, row["size"] or 0, row["meter_type"]),
    )

    return {
        "rows": rows,
        "summary": {
            "quantity": len(rows),
            "total_value": total_value,
        },
        "type_totals": type_totals,
    }


def get_stored_meters_report(
    db: Session,
    from_date: date,
    to_date: date,
    min_size: int | None = None,
    max_size: int | None = None,
):
    start_dt = datetime.combine(from_date, datetime.min.time())
    end_dt = datetime.combine(to_date, datetime.max.time())
    tracked_activity_types = {"Store Meter", "Install", "Sell"}
    storage_end_activity_types = {"Install", "Sell"}

    stmt = (
        select(MeterActivities, Meters, MeterTypeLU, ActivityTypeLU)
        .join(ActivityTypeLU, ActivityTypeLU.id == MeterActivities.activity_type_id)
        .join(Meters, Meters.id == MeterActivities.meter_id)
        .join(MeterTypeLU, MeterTypeLU.id == Meters.meter_type_id)
        .where(
            ActivityTypeLU.name.in_(tracked_activity_types),
            MeterActivities.timestamp_start <= end_dt,
        )
        .order_by(
            Meters.id.asc(),
            MeterActivities.timestamp_start.asc(),
            MeterActivities.id.asc(),
            Meters.serial_number.asc(),
        )
    )

    if min_size is not None:
        stmt = stmt.where(MeterTypeLU.size >= min_size)
    if max_size is not None:
        stmt = stmt.where(MeterTypeLU.size <= max_size)

    activities_by_meter = {}
    for activity, meter, meter_type, activity_type in db.execute(stmt).all():
        activities_by_meter.setdefault(meter.id, []).append(
            {
                "activity": activity,
                "activity_type": activity_type.name,
                "meter": meter,
                "meter_type": meter_type,
            }
        )

    timeline = []
    current_stored_by_meter = {}

    for meter_events in activities_by_meter.values():
        for index, event in enumerate(meter_events):
            if event["activity_type"] != "Store Meter":
                continue

            store_activity = event["activity"]
            out_event = next(
                (
                    candidate
                    for candidate in meter_events[index + 1 :]
                    if candidate["activity_type"] in storage_end_activity_types
                ),
                None,
            )
            out_activity = out_event["activity"] if out_event else None
            out_activity_type = out_event["activity_type"] if out_event else None
            stored_at = store_activity.timestamp_start
            out_at = out_activity.timestamp_start if out_activity else None

            if stored_at > end_dt or (out_at is not None and out_at < start_dt):
                continue

            meter = event["meter"]
            meter_type = event["meter_type"]
            interval = {
                "id": store_activity.id,
                "activity_id": store_activity.id,
                "meter_id": meter.id,
                "serial_number": meter.serial_number,
                "meter_type_id": meter_type.id,
                "meter_type": _meter_type_label(meter_type),
                "stored_date": stored_at,
                "out_of_storage_date": out_at,
                "out_of_storage_activity_type": out_activity_type,
                "is_currently_stored": out_at is None or out_at > end_dt,
            }
            timeline.append(interval)

            if interval["is_currently_stored"]:
                current_stored_by_meter[meter.id] = {
                    "event": event,
                    "interval": interval,
                }

    rows = []
    type_totals_by_id = {}
    total_value = 0.0

    current_stored = sorted(
        current_stored_by_meter.values(),
        key=lambda row: (
            row["event"]["meter_type"].size is None,
            row["event"]["meter_type"].size or 0,
            row["event"]["meter"].serial_number,
        ),
    )

    for stored_meter in current_stored:
        meter = stored_meter["event"]["meter"]
        meter_type = stored_meter["event"]["meter_type"]
        interval = stored_meter["interval"]
        price = float(meter.price or 0)
        total_value += price
        meter_type_label = _meter_type_label(meter_type)

        rows.append(
            {
                "id": meter.id,
                "store_activity_id": interval["activity_id"],
                "stored_date": interval["stored_date"],
                "serial_number": meter.serial_number,
                "meter_owner": meter.meter_owner,
                "contact_name": meter.contact_name,
                "status": "Warehouse",
                "price": price,
                "meter_type_id": meter_type.id,
                "meter_type": meter_type_label,
                "brand": meter_type.brand,
                "series": meter_type.series,
                "model": meter_type.model,
                "size": meter_type.size,
                "description": meter_type.description,
            }
        )

        if meter_type.id not in type_totals_by_id:
            type_totals_by_id[meter_type.id] = {
                "id": meter_type.id,
                "meter_type": meter_type_label,
                "brand": meter_type.brand,
                "series": meter_type.series,
                "model": meter_type.model,
                "size": meter_type.size,
                "description": meter_type.description,
                "quantity": 0,
                "total_value": 0.0,
            }
        type_totals_by_id[meter_type.id]["quantity"] += 1
        type_totals_by_id[meter_type.id]["total_value"] += price

    timeline.sort(key=lambda row: (row["stored_date"], row["serial_number"]))
    type_totals = sorted(
        type_totals_by_id.values(),
        key=lambda row: (row["size"] is None, row["size"] or 0, row["meter_type"]),
    )

    return {
        "rows": rows,
        "summary": {
            "quantity": len(rows),
            "total_value": total_value,
        },
        "type_totals": type_totals,
        "timeline": timeline,
    }


def get_installed_meters_report(
    db: Session,
    from_date: date,
    to_date: date,
    min_size: int | None = None,
    max_size: int | None = None,
):
    start_dt = datetime.combine(from_date, datetime.min.time())
    end_dt = datetime.combine(to_date, datetime.max.time())

    stmt = (
        select(MeterActivities, Meters, MeterTypeLU, Locations, Wells)
        .join(ActivityTypeLU, ActivityTypeLU.id == MeterActivities.activity_type_id)
        .join(Meters, Meters.id == MeterActivities.meter_id)
        .join(MeterTypeLU, MeterTypeLU.id == Meters.meter_type_id)
        .join(Locations, Locations.id == MeterActivities.location_id, isouter=True)
        .join(Wells, Wells.location_id == MeterActivities.location_id, isouter=True)
        .where(
            ActivityTypeLU.name == "Install",
            MeterActivities.timestamp_start >= start_dt,
            MeterActivities.timestamp_start <= end_dt,
        )
        .order_by(MeterActivities.timestamp_start.asc(), Meters.serial_number.asc())
    )

    if min_size is not None:
        stmt = stmt.where(MeterTypeLU.size >= min_size)
    if max_size is not None:
        stmt = stmt.where(MeterTypeLU.size <= max_size)

    rows = []
    type_totals_by_id = {}
    total_value = 0.0

    for activity, meter, meter_type, location, well in db.execute(stmt).all():
        price = float(meter.price or 0)
        total_value += price
        meter_type_label = _meter_type_label(meter_type)

        rows.append(
            {
                "id": activity.id,
                "activity_id": activity.id,
                "installed_date": activity.timestamp_start,
                "serial_number": meter.serial_number,
                "meter_owner": meter.meter_owner,
                "contact_name": meter.contact_name,
                "water_users": activity.water_users,
                "well_ra_number": well.ra_number if well else None,
                "trss": location.trss if location else None,
                "price": price,
                "meter_type_id": meter_type.id,
                "meter_type": meter_type_label,
                "brand": meter_type.brand,
                "series": meter_type.series,
                "model": meter_type.model,
                "size": meter_type.size,
                "description": meter_type.description,
            }
        )

        if meter_type.id not in type_totals_by_id:
            type_totals_by_id[meter_type.id] = {
                "id": meter_type.id,
                "meter_type": meter_type_label,
                "brand": meter_type.brand,
                "series": meter_type.series,
                "model": meter_type.model,
                "size": meter_type.size,
                "description": meter_type.description,
                "quantity": 0,
                "total_value": 0.0,
            }
        type_totals_by_id[meter_type.id]["quantity"] += 1
        type_totals_by_id[meter_type.id]["total_value"] += price

    type_totals = sorted(
        type_totals_by_id.values(),
        key=lambda row: (row["size"] is None, row["size"] or 0, row["meter_type"]),
    )

    return {
        "rows": rows,
        "summary": {
            "quantity": len(rows),
            "total_value": total_value,
        },
        "type_totals": type_totals,
    }


def build_sold_meters_pdf(
    db: Session,
    from_date: date,
    to_date: date,
    min_size: int | None = None,
    max_size: int | None = None,
):
    report = get_sold_meters_report(db, from_date, to_date, min_size, max_size)
    meter_type_chart = _make_meter_type_bar_chart(
        report["type_totals"],
        "Meters Sold",
    )

    html_content = templates.get_template("sold_meters_report.html").render(
        rows=report["rows"],
        summary=report["summary"],
        type_totals=report["type_totals"],
        meter_type_chart=meter_type_chart,
        from_date=from_date,
        to_date=to_date,
        min_size=min_size,
        max_size=max_size,
    )
    pdf_io = BytesIO()
    HTML(string=html_content).write_pdf(pdf_io)
    pdf_io.seek(0)
    return pdf_io


def build_stored_meters_pdf(
    db: Session,
    from_date: date,
    to_date: date,
    min_size: int | None = None,
    max_size: int | None = None,
):
    report = get_stored_meters_report(db, from_date, to_date, min_size, max_size)
    meter_type_chart = _make_meter_type_bar_chart(
        report["type_totals"],
        "Meters Stored",
    )

    html_content = templates.get_template("stored_meters_report.html").render(
        rows=report["rows"],
        summary=report["summary"],
        type_totals=report["type_totals"],
        meter_type_chart=meter_type_chart,
        from_date=from_date,
        to_date=to_date,
        min_size=min_size,
        max_size=max_size,
    )
    pdf_io = BytesIO()
    HTML(string=html_content).write_pdf(pdf_io)
    pdf_io.seek(0)
    return pdf_io


def build_installed_meters_pdf(
    db: Session,
    from_date: date,
    to_date: date,
    min_size: int | None = None,
    max_size: int | None = None,
):
    report = get_installed_meters_report(db, from_date, to_date, min_size, max_size)
    meter_type_chart = _make_meter_type_bar_chart(
        report["type_totals"],
        "Meters Installed",
    )

    html_content = templates.get_template("installed_meters_report.html").render(
        rows=report["rows"],
        summary=report["summary"],
        type_totals=report["type_totals"],
        meter_type_chart=meter_type_chart,
        from_date=from_date,
        to_date=to_date,
        min_size=min_size,
        max_size=max_size,
    )
    pdf_io = BytesIO()
    HTML(string=html_content).write_pdf(pdf_io)
    pdf_io.seek(0)
    return pdf_io


def build_meter_list_pdf(db: Session, from_township: int, to_township: int):
    statement = (
        select(
            Meters.serial_number,
            Locations.trss,
            Meters.water_users,
            Wells.ra_number,
            MeterTypeLU.size,
            MeterStatusLU.status_name,
        )
        .select_from(Meters)
        .join(Meters.location)
        .join(Meters.status)
        .outerjoin(Meters.well)
        .outerjoin(Meters.meter_type)
        .where(MeterStatusLU.status_name == "Installed")
    )
    rows = []
    for row in db.execute(statement):
        prefix, separator, remainder = (row.trss or "").strip().partition(".")
        if not (separator and remainder and prefix.isascii() and prefix.isdecimal()):
            continue
        township = int(prefix)
        if from_township <= township <= to_township:
            rows.append((township, row))
    if not rows:
        return None
    rows.sort(key=lambda item: (item[0], item[1].trss, item[1].serial_number))
    html = templates.get_template("meter_list.html").render(
        rows=[row for _, row in rows],
        start=from_township,
        end=to_township,
        today=date.today(),
    )
    return BytesIO(HTML(string=html).write_pdf())
