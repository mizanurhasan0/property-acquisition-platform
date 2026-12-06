import { expect, type Locator, type Page } from "@playwright/test";
import { NL, type LeadInput } from "../support/data";

/** Dutch property form (/nl/verkoop-uw-woning). Locators use roles and visible labels only. */
export class LeadFormPage {
  readonly heading: Locator;
  readonly next: Locator;
  readonly previous: Locator;
  readonly submit: Locator;
  readonly errorSummary: Locator;

  constructor(readonly page: Page) {
    this.heading = page.locator('main section[aria-labelledby$="-title"] h2');
    this.next = page.getByRole("button", { name: "Volgende" });
    this.previous = page.getByRole("button", { name: "Vorige" });
    this.submit = page.getByRole("button", { name: /Aanvraag verzenden|Bezig met verzenden/ });
    this.errorSummary = page
      .getByRole("alert")
      .filter({ hasText: /Controleer|fout|ontbreken|opgelost/i })
      .first();
  }

  async open(path = "/nl/verkoop-uw-woning"): Promise<void> {
    await this.page.goto(path);
    await this.expectStep(path.includes("type=") ? 2 : 1);
  }

  /** Waits for hydration + the given step (progress text "Stap n van 8"). */
  async expectStep(n: number): Promise<void> {
    await expect(this.page.getByText(`Stap ${n} van 8`)).toBeVisible();
  }

  /**
   * After a failed "Volgende" the error summary stays until the corrected field is blurred; clicking "Volgende"
   * directly would blur it on mousedown, the layout would jump and the click would be lost. Blur first, wait for
   * the summary to go, then continue.
   */
  async settle(): Promise<void> {
    await this.page.keyboard.press("Tab");
    await expect(this.page.locator("#hb-summary-title")).toHaveCount(0);
  }

  async clickNext(): Promise<void> {
    await this.next.click();
  }

  field(label: string): Locator {
    return this.page.getByLabel(label, { exact: false }).first();
  }

  async chooseType(type: LeadInput["type"]): Promise<void> {
    await this.page
      .getByRole("radio", { name: new RegExp(`^${NL.type[type]}`) })
      .check({ force: true });
  }

  async fillLocation(
    l: Pick<LeadInput, "street" | "houseNumber" | "postalCode" | "city">,
  ): Promise<void> {
    await this.page.getByLabel("Straat").fill(l.street);
    await this.page.getByLabel("Huisnummer").fill(l.houseNumber);
    await this.page.getByLabel("Postcode").fill(l.postalCode);
    await this.page.getByLabel("Plaats").fill(l.city);
  }

  async fillDetails(
    l: Pick<
      LeadInput,
      "livingArea" | "unitCount" | "constructionYear" | "condition" | "description"
    >,
  ): Promise<void> {
    await this.page.getByLabel("Woonoppervlakte").fill(String(l.livingArea).replace(".", ","));
    await this.page.getByLabel("Aantal wooneenheden").fill(String(l.unitCount));
    await this.page.getByLabel("Bouwjaar").fill(String(l.constructionYear));
    await this.page
      .getByLabel("Staat van onderhoud")
      .selectOption({ label: NL.condition[l.condition] });
    if (l.description) await this.page.getByLabel("Beschrijving").fill(l.description);
  }

  async fillRental(
    l: Pick<LeadInput, "rented" | "tenantCount" | "monthlyRent" | "agreementInformation">,
  ): Promise<void> {
    await this.page
      .getByRole("radio", { name: l.rented ? "Ja, verhuurd" : "Nee, niet verhuurd" })
      .check({ force: true });
    if (l.rented) {
      await this.page.getByLabel("Aantal huurders").fill(String(l.tenantCount));
      await this.page
        .getByLabel("Totale maandelijkse huur")
        .fill(String(l.monthlyRent).replace(".", ","));
      if (l.agreementInformation)
        await this.page
          .getByLabel("Informatie over de huurovereenkomst")
          .fill(l.agreementInformation);
    }
  }

  async chooseOwnerType(t: LeadInput["ownerType"]): Promise<void> {
    await this.page
      .getByRole("radio", { name: new RegExp(`^${NL.owner[t]}`) })
      .check({ force: true });
  }

  async fillContact(
    l: Pick<LeadInput, "firstName" | "lastName" | "email" | "phone" | "contactMethod">,
  ): Promise<void> {
    await this.page.getByLabel("Voornaam").fill(l.firstName);
    await this.page.getByLabel("Achternaam").fill(l.lastName);
    await this.page.getByLabel("E-mailadres").fill(l.email);
    await this.page.getByLabel("Telefoonnummer").fill(l.phone);
    await this.page
      .getByRole("radio", { name: NL.contact[l.contactMethod], exact: true })
      .check({ force: true });
  }

  async acceptPrivacy(): Promise<void> {
    await this.page.getByRole("checkbox", { name: /privacyverklaring/ }).check();
  }

  /** Fills steps 1-7 from the given lead and lands on the review step (8). */
  async fillUntilReview(l: LeadInput): Promise<void> {
    await this.chooseType(l.type);
    await this.clickNext();
    await this.expectStep(2);
    await this.fillLocation(l);
    await this.clickNext();
    await this.expectStep(3);
    await this.fillDetails(l);
    await this.clickNext();
    await this.expectStep(4);
    await this.fillRental(l);
    await this.clickNext();
    await this.expectStep(5);
    await this.chooseOwnerType(l.ownerType);
    await this.clickNext();
    await this.expectStep(6);
    await this.fillContact(l);
    await this.clickNext();
    await this.expectStep(7);
    if (l.message) await this.page.getByLabel("Uw bericht").fill(l.message);
    await this.clickNext();
    await this.expectStep(8);
  }

  /** Reads the reference number from the success screen. */
  async leadNumber(): Promise<string> {
    const el = this.page.getByTestId("lead-number");
    await expect(el).toBeVisible();
    return (await el.textContent())!.trim();
  }
}
