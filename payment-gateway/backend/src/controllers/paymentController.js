const Transaction = require('../models/Transaction');
const axios = require('axios');
const { signRequest } = require('../../utils/hmac');

/**
 * 1. Create QR code payload & store pending transaction in MongoDB
 */
const createQR = async (req, res) => {
  try {
    const { orderId, amount } = req.body;
    Amount=Number(amount);
    OrderId=String(orderId);

    if (!OrderId || Amount === undefined || Amount === null) {
      return res.status(400).json({
        success: false,
        message: 'orderId and amount are required',
      });
    }


    //  atomic creation of QR
    let transaction = await Transaction.findOneAndUpdate(
      {
    orderId: OrderId,

    },
    {$setOnInsert: {
      orderId: OrderId,
      amount:Amount,
      currency: 'INR',
      status: [{ state: "pending" } ]
    }
    }
    ,
    {
      upsert:true
    });

    if(transaction){
      const latestStatus = transaction.status.at(-1)?.state;
    if(latestStatus==="success"){
      return res.status(409).json({message:"This payment has already been completed"})

    }else if(latestStatus==="pending"){
      return res.status(409).json({message:"An active QR code already exists for this order. Please complete or wait for it to expire."})
    }else if(latestStatus==="failed"){ 

      
      const updated=await Transaction.findOneAndUpdate(
        {_id:transaction._id,
          $expr:{
            $eq:[{$last:"$status.state"},"failed"]
          }
 
        },
        {
          $push: { status: { state: "pending" } }
        },
        {
          new:true
        }
      )

      if(!updated){
      return res.status(409).json({message:"An active QR code already exists for this order. Please complete or wait for it to expire."})
      }
    }
   } 


  transaction=await Transaction.findOne({orderId:OrderId});
  if(transaction)  {
 // Format QR payload exactly as requested
    const Payload = {
      orderId: OrderId,
      transactionId: transaction._id.toString(),
      amount: Amount,
      currency: 'INR',
      timestamp: Date.now(),
    };

    const finalQrString = JSON.stringify(Payload);

    return res.status(201).json({
      success: true,
      qrString: finalQrString,
      transactionId: transaction._id,
      orderId: OrderId,
      amount: Amount,
      status: "success",
    });

  } 

   
  } catch (error) {
    console.error('Error creating QR:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate QR code',
      error: error.message,
    });
  }
};

/**
 * 2. Process decoded QR status update from Dummy UPI App & trigger Webhook
 */
const processPayment = async (req, res) => {
  try {
    const { transactionId, status } = req.body;

    if (!transactionId || !status) {
      return res.status(400).json({
        success: false,
        message: 'transactionId and status are required',
      });
    }


    const transaction = await Transaction.findById(transactionId);

    
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }
    if (transaction.status=="success") {
      return res.status(404).json({
        success: false,
        message: 'payment already done,Thank you'
      });
    }
    transaction.status="success";
    await transaction.save();
    const path="/api/psp/transactionSucced";
    const merchantUrl =process.env.MERCHANT_URL;
    let webhookStatus = 'not_configured';
    const rawBody={
            transactionId: transaction._id.toString(),
            orderId: transaction.orderId,
            amount: transaction.amount,
            currency: transaction.currency,
            timestamp: Date.now(),
          };

    if (merchantUrl) {
      try {
        console.log(`Sending webhook notification to Delivery App at: ${merchantUrl}`);
        await axios.post(
          `${merchantUrl}${path}`,
          rawBody
           ,  
          {
            headers:{
              ...signRequest({
                method: 'POST',
                path,
                rawBody: JSON.stringify(rawBody),
              })
            },
            timeout: 10000
          }
        );
        webhookStatus = 'delivered';
        console.log(`Webhook sent successfully to ${merchantUrl}`);
      } catch (webhookError) {
        console.error('Webhook sending failed:', webhookError.message);
        webhookStatus = `failed: ${webhookError.message}`;
      }
    }

    return res.status(200).json({
      success: true,
      message: `Transaction status updated to ${transaction.status}`,
      transaction,
      webhookStatus,
    });
  } catch (error) {
    console.error('Error processing payment:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process payment',
      error: error.message,
    });
  }
};

/**
 * 3. Fetch transaction status by ID
 */
const getTransactionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const transaction = await Transaction.findById(id);

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }

    return res.status(200).json({
      success: true,
      transaction,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

module.exports = {
  createQR,
  processPayment,
  getTransactionStatus,
};
