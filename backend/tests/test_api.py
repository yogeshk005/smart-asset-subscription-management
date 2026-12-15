from datetime import timedelta

from app.services.dates import today_ist


def employee_payload(**updates):
    payload = {
        "employee_id": "EMP-100",
        "employee_name": "Avery Example",
        "email": "avery@example.com",
        "department": "Engineering",
        "employment_status": "Active",
    }
    return payload | updates


def asset_payload(**updates):
    payload = {
        "asset_code": "AST-100",
        "asset_name": "Developer Laptop",
        "asset_category": "Laptop",
        "brand": "Example",
        "model": "Model X",
        "serial_number": "SERIAL-100",
        "purchase_date": "2026-01-01",
        "purchase_price": "1200.00",
        "warranty_expiry_date": "2027-01-01",
    }
    return payload | updates


def subscription_payload(**updates):
    payload = {
        "subscription_name": "Design Suite",
        "service_provider": "Example Inc",
        "subscription_category": "Productivity Software",
        "subscription_cost": "100.00",
        "billing_cycle": "Monthly",
        "subscription_start_date": "2026-01-31",
        "next_renewal_date": "2026-01-31",
        "total_licenses": 10,
        "used_licenses": 4,
        "subscription_status": "Active",
    }
    return payload | updates


def test_asset_assignment_transitions_and_employee_detail(client):
    employee_response = client.post("/employees", json=employee_payload())
    assert employee_response.status_code == 201, employee_response.text
    employee = employee_response.json()
    assert len(client.get("/employees?department=Engineering&status=Active").json()) == 1
    asset_response = client.post("/assets", json=asset_payload())
    assert asset_response.status_code == 201
    asset = asset_response.json()
    assert asset["asset_status"] == "Available"

    assigned = client.post(f"/assets/{asset['id']}/assign", json={"employee_id": employee["id"]})
    assert assigned.status_code == 200
    assert assigned.json()["asset_status"] == "Assigned"
    assert assigned.json()["assigned_employee_id"] == employee["id"]
    assert assigned.json()["history"][0]["action"] == "Assigned"
    assert client.get(f"/employees/{employee['id']}").json()["assets"][0]["id"] == asset["id"]

    rejected_status_change = client.patch(f"/assets/{asset['id']}", json={"asset_status": "Available"})
    assert rejected_status_change.status_code == 409
    inactive = client.post(
        "/employees",
        json=employee_payload(employee_id="EMP-101", email="inactive@example.com", employment_status="Inactive"),
    ).json()
    inactive_assignment = client.post(
        f"/assets/{asset['id']}/unassign",
    )
    assert inactive_assignment.status_code == 200
    rejected_assignment = client.post(
        f"/assets/{asset['id']}/assign", json={"employee_id": inactive["id"]}
    )
    assert rejected_assignment.status_code == 409
    unassigned = client.post(f"/assets/{asset['id']}/unassign")
    assert unassigned.status_code == 409
    restored = client.post(f"/assets/{asset['id']}/assign", json={"employee_id": employee["id"]})
    assert restored.status_code == 200
    unassigned = client.post(f"/assets/{asset['id']}/unassign")
    assert unassigned.status_code == 200
    assert unassigned.json()["asset_status"] == "Available"
    assert [row["action"] for row in unassigned.json()["history"]] == [
        "Unassigned", "Assigned", "Unassigned", "Assigned",
    ]
    filtered_assets = client.get(
        "/assets?category=Laptop&status=Available&search=SERIAL-100&sort_by=purchase_price&order=asc"
    )
    assert [item["id"] for item in filtered_assets.json()] == [asset["id"]]


def test_create_and_merged_patch_date_and_license_validation(client):
    bad_asset = client.post(
        "/assets",
        json=asset_payload(purchase_date="2026-02-01", warranty_expiry_date="2026-01-31"),
    )
    assert bad_asset.status_code == 422
    valid_asset = client.post("/assets", json=asset_payload())
    assert valid_asset.status_code == 201
    duplicate_asset = client.post(
        "/assets", json=asset_payload(asset_code="AST-101", serial_number="SERIAL-100")
    )
    assert duplicate_asset.status_code == 409

    bad_subscription = client.post(
        "/subscriptions", json=subscription_payload(used_licenses=11)
    )
    assert bad_subscription.status_code == 422

    subscription = client.post("/subscriptions", json=subscription_payload())
    assert subscription.status_code == 201
    subscription_id = subscription.json()["id"]
    assert len(client.get("/subscriptions?status=Active&billing_cycle=Monthly").json()) == 1
    bad_license_patch = client.patch(
        f"/subscriptions/{subscription_id}", json={"total_licenses": 3}
    )
    assert bad_license_patch.status_code == 422
    bad_date_patch = client.patch(
        f"/subscriptions/{subscription_id}", json={"subscription_start_date": "2026-02-01"}
    )
    assert bad_date_patch.status_code == 422
    null_date_patch = client.patch(
        f"/subscriptions/{subscription_id}", json={"next_renewal_date": None}
    )
    assert null_date_patch.status_code == 422
    unchanged = client.get(f"/subscriptions/{subscription_id}").json()
    assert unchanged["total_licenses"] == 10
    assert unchanged["subscription_start_date"] == "2026-01-31"


def test_calendar_renewal_and_dashboard_alerts(client):
    subscription = client.post("/subscriptions", json=subscription_payload())
    subscription_id = subscription.json()["id"]
    renewed = client.post(f"/subscriptions/{subscription_id}/renew")
    assert renewed.status_code == 200
    assert renewed.json()["next_renewal_date"] == "2026-02-28"
    assert renewed.json()["renewal_history"][0]["previous_renewal_date"] == "2026-01-31"

    today = today_ist()
    client.post(
        "/subscriptions",
        json=subscription_payload(
            subscription_name="Upcoming",
            service_provider="Example Cloud",
            subscription_start_date=today.isoformat(),
            next_renewal_date=(today + timedelta(days=10)).isoformat(),
            subscription_cost="300.00",
        ),
    )
    client.post(
        "/subscriptions",
        json=subscription_payload(
            subscription_name="Expired",
            subscription_status="Expired",
            subscription_cost="900.00",
            subscription_start_date=today.isoformat(),
            next_renewal_date=(today + timedelta(days=3)).isoformat(),
        ),
    )
    client.post(
        "/assets",
        json=asset_payload(
            asset_code="AST-ALERT",
            serial_number="SERIAL-ALERT",
            purchase_date=today.isoformat(),
            warranty_expiry_date=(today + timedelta(days=7)).isoformat(),
        ),
    )
    summary = client.get("/dashboard/summary").json()
    assert summary["active_software_subscriptions"] == 2
    assert summary["estimated_monthly_subscription_expenses"] == 400.0
    assert summary["subscriptions_renewing_within_30_days"] == 1
    assert summary["assets_with_warranty_expiring_within_30_days"] == 1
    alerts = client.get("/dashboard/upcoming-renewals").json()
    assert [item["subscription_name"] for item in alerts["renewals"]] == ["Upcoming"]
    assert len(alerts["warranties"]) == 1


def test_local_frontend_cors_preflight(client):
    for origin in (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ):
        response = client.options(
            "/employees",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )
        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == origin
