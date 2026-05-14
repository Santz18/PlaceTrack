from app import create_app
from models import db
from models.user import User
from models.placement import Placement


app = create_app()


def create_user(email, password, role, first_name, last_name, student_number=None):
    existing = User.query.filter_by(email=email).first()

    if existing:
        return existing

    user = User(
        email=email,
        role=role,
        first_name=first_name,
        last_name=last_name,
        student_number=student_number,
        is_active=True,
        is_locked=False,
    )

    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    return user


with app.app_context():
    print("Resetting database...")

    db.drop_all()
    db.create_all()

    print("Creating users...")

    admin = create_user(
        email="admin@placementtrack.ac.uk",
        password="AdminPass123!",
        role="admin",
        first_name="Admin",
        last_name="Manager"
    )

    student1 = create_user(
        email="alice.student@placementtrack.ac.uk",
        password="StudentPass123!",
        role="student",
        first_name="Alice",
        last_name="Johnson",
        student_number="S1001"
    )

    student2 = create_user(
        email="ben.student@placementtrack.ac.uk",
        password="StudentPass123!",
        role="student",
        first_name="Ben",
        last_name="Williams",
        student_number="S1002"
    )

    student3 = create_user(
        email="chloe.student@placementtrack.ac.uk",
        password="StudentPass123!",
        role="student",
        first_name="Chloe",
        last_name="Patel",
        student_number="S1003"
    )

    print("Creating placements...")

    placements = [
        Placement(
            student_id=student1.id,
            company="CyberShield Ltd",
            role_title="Cyber Security Analyst Intern",
            location="London",
            start_date="2026-06-01",
            end_date="2026-09-01",
            supervisor_name="Sarah Green",
            supervisor_email="sarah.green@cybershield.example",
            status="pending",
        ),
        Placement(
            student_id=student2.id,
            company="NorthBank Finance",
            role_title="Risk and Compliance Placement Student",
            location="Manchester",
            start_date="2026-07-01",
            end_date="2026-12-20",
            supervisor_name="Daniel Brooks",
            supervisor_email="daniel.brooks@northbank.example",
            status="approved",
        ),
        Placement(
            student_id=student3.id,
            company="HealthTech Solutions",
            role_title="Software Testing Placement Student",
            location="Birmingham",
            start_date="2026-06-15",
            end_date="2026-10-15",
            supervisor_name="Maya Singh",
            supervisor_email="maya.singh@healthtech.example",
            status="rejected",
        ),
        Placement(
            student_id=student1.id,
            company="SecureCloud Systems",
            role_title="Cloud Security Assistant",
            location="Remote",
            start_date="2026-09-10",
            end_date="2027-01-15",
            supervisor_name="Oliver Reed",
            supervisor_email="oliver.reed@securecloud.example",
            status="active",
        ),
    ]

    db.session.add_all(placements)
    db.session.commit()

    print("\nMock database created successfully.\n")

    print("Admin login:")
    print("Email: admin@placementtrack.ac.uk")
    print("Password: AdminPass123!")

    print("\nStudent logins:")
    print("Alice: alice.student@placementtrack.ac.uk / StudentPass123!")
    print("Ben: ben.student@placementtrack.ac.uk / StudentPass123!")
    print("Chloe: chloe.student@placementtrack.ac.uk / StudentPass123!")
