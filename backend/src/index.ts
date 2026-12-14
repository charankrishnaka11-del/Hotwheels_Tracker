      continue; // Do not overwrite a previous known state with a failed check.
    }

    checkedProducts += 1;
    const previousResults = getPreviousResults(statusStore, product.id);

    // A notification is sent only for a known out_of_stock -> in_stock transition.
    // Unknown results do not count as out of stock or as a restock.
    const restockMessage = formatStatusChangeAlert(
      previousResults,
      results,
      product.name
    );

    if (restockMessage && config.telegram.enabled && product.notifyOnRestock) {
      const sent = await sendTelegramMessage({
        chat_id: config.telegram.chatId,
        text: restockMessage,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      });

      if (sent) {
        restockAlertsSent += 1;
        console.log(`Restock alert sent for ${product.id}.`);
      } else {
        console.warn(`Telegram delivery failed for ${product.id}.`);
      }
    }

    const known = results.filter(r => r.stockLevel !== 'unknown' && !r.error);
    const available = known.filter(r => r.available).length;
    console.log(
      `Known results: ${known.length}/${results.length}; available: ${available}.`
    );

    // Persist results for transition detection on the next run.
    // Note: location-specific checking is not implemented by the current Blinkit checker.
    Object.assign(
      statusStore,
      updateStatus(statusStore, product.id, product.name, results)
    );
  }

  saveStatus(statusStore);
  console.log(`\nCheck complete. Products checked: ${checkedProducts}. Restock alerts sent: ${restockAlertsSent}.`);
  console.log('No periodic summaries are sent.');
}

main().catch(error => {
  console.error('Fatal stock-check error:', error);
  process.exitCode = 1;
});
