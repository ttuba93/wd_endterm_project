from fastapi import APIRouter

from ..schemas import Activity, CalcIn, CalcOut, Sex

router = APIRouter(prefix="/tools", tags=["Tools"])

ACTIVITY_FACTORS = {
    Activity.sedentary: 1.2,
    Activity.light: 1.375,
    Activity.moderate: 1.55,
    Activity.active: 1.725,
}


def bmi_category(bmi: float) -> str:
    if bmi < 18.5:
        return "underweight"
    if bmi < 25:
        return "healthy range"
    if bmi < 30:
        return "overweight"
    return "obese"


@router.post("/calculate", response_model=CalcOut)
def calculate(data: CalcIn):
    bmi = data.weight_kg / ((data.height_cm / 100) ** 2)
    bmr = 10 * data.weight_kg + 6.25 * data.height_cm - 5 * data.age + (5 if data.sex == Sex.male else -161)
    return CalcOut(
        bmi=round(bmi, 1),
        bmi_category=bmi_category(bmi),
        bmr=round(bmr),
        daily_calories=round(bmr * ACTIVITY_FACTORS[data.activity]),
        water_ml=round(data.weight_kg * 33 / 50) * 50,
    )
