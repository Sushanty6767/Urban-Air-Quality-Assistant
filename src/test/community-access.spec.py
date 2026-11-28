"""Integration regression: run after provisioning a temporary Lovable test session."""
import asyncio
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context


async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        owner = await signed_in_context(browser)
        page = await owner.new_page()
        await page.goto("http://localhost:8080/family", wait_until="networkidle")
        rows = await page.evaluate("""async () => {
          const {supabase} = await import('/src/integrations/supabase/client.ts');
          const {data} = await supabase.auth.getUser();
          if (!data.user) throw new Error('Test account required');
          const privateRow = await supabase.from('air_community').insert({
            user_id: data.user.id, action: 'Private security regression action'
          }).select('id,is_shared').single();
          if (privateRow.error) throw new Error(privateRow.error.message);
          const sharedRow = await supabase.from('air_community').insert({
            user_id: data.user.id, action: 'Shared security regression action', is_shared: true
          }).select('id,is_shared').single();
          if (sharedRow.error) throw new Error(sharedRow.error.message);
          return {private: privateRow.data, shared: sharedRow.data};
        }""")
        try:
            assert rows["private"]["is_shared"] is False, "New records must be private"
            assert rows["shared"]["is_shared"] is True, "Explicit sharing must remain available"
            guest = await browser.new_context()
            public_page = await guest.new_page()
            await public_page.goto("http://localhost:8080/family", wait_until="networkidle")
            result = await public_page.evaluate("""async (ids) => {
              const {supabase} = await import('/src/integrations/supabase/client.ts');
              const visible = await supabase.from('air_community')
                .select('id,action,created_at,is_shared').in('id', ids);
              if (visible.error) throw new Error(visible.error.message);
              const identifiers = await supabase.from('air_community').select('user_id');
              return {visible: visible.data.map(row => row.id), identifierDenied: !!identifiers.error};
            }""", [rows["private"]["id"], rows["shared"]["id"]])
            assert result["visible"] == [rows["shared"]["id"]], "Guests must not read private rows"
            assert result["identifierDenied"], "Account identifiers must not be public"
            owner_rows = await page.evaluate("""async (ids) => {
              const {supabase} = await import('/src/integrations/supabase/client.ts');
              const result = await supabase.from('air_community').select('id').in('id', ids);
              if (result.error) throw new Error(result.error.message);
              return result.data.map(row => row.id);
            }""", [rows["private"]["id"], rows["shared"]["id"]])
            assert set(owner_rows) == {rows["private"]["id"], rows["shared"]["id"]}
            await page.get_by_role("button", name="Join & share my action").click()
            await page.get_by_text("Your clean-air action was shared.", exact=True).wait_for()
            assert await page.get_by_text("I joined the clean-air challenge by avoiding open waste burning.", exact=True).count() >= 1
            print("PASS: private defaults, public shared-only access, hidden identifiers, owner reads, sharing flow")
        finally:
            await page.evaluate("""async (ids) => {
              const {supabase} = await import('/src/integrations/supabase/client.ts');
              const result = await supabase.from('air_community').delete().in('id', ids);
              if (result.error) throw new Error(result.error.message);
            }""", [rows["private"]["id"], rows["shared"]["id"]])
            await browser.close()


if __name__ == "__main__":
    asyncio.run(main())